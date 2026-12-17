package com.dagantara.backend.modules.inventory.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.inventory.repository.InventoryReservationRepository;
import com.dagantara.backend.modules.inventory.repository.InventoryReservationRepository.ExpiryCandidate;
import com.dagantara.backend.modules.inventory.repository.InventoryReservationRepository.Reservation;
import com.dagantara.backend.modules.inventory.repository.InventoryReservationRepository.State;
import com.dagantara.backend.modules.inventory.repository.InventoryStockRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryReservationService {
    private static final Duration RESERVATION_TTL = Duration.ofHours(24);
    private final InventoryReservationRepository reservations;
    private final InventoryStockRepository stock;
    private final Clock clock;

    @org.springframework.beans.factory.annotation.Autowired
    public InventoryReservationService(InventoryReservationRepository reservations, InventoryStockRepository stock) {
        this(reservations, stock, Clock.systemUTC());
    }

    public InventoryReservationService(InventoryReservationRepository reservations, InventoryStockRepository stock, Clock clock) {
        this.reservations = reservations;
        this.stock = stock;
        this.clock = clock;
    }

    /** Called inside the Checkout transaction, with its server-created order ID and creation instant. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ReservationResult reserve(UUID tenantId, UUID orderId, Map<UUID, Long> quantities, Instant orderCreatedAt) {
        if (tenantId == null || orderId == null || quantities == null || quantities.isEmpty() || orderCreatedAt == null
                || quantities.values().stream().anyMatch(q -> q == null || q <= 0)) {
            throw badRequest("A reservation requires tenant, order, creation time, and positive variant quantities");
        }
        Map<UUID, Long> sorted = new TreeMap<>(quantities);
        reservations.lockVariants(tenantId, sorted.keySet());
        if (reservations.reservationExists(tenantId, orderId)) {
            throw conflict("A reservation already exists for this order");
        }
        Instant createdAt = orderCreatedAt;
        Instant expiresAt = createdAt.plus(RESERVATION_TTL);
        if (createdAt.isAfter(clock.instant())) throw badRequest("Order creation time cannot be in the future");
        UUID warehouseId = stock.ensureDefaultWarehouse(tenantId);
        sorted.keySet().forEach(variantId -> reservations.ensureStockBalance(tenantId, warehouseId, variantId));
        OffsetDateTime databaseNow = OffsetDateTime.ofInstant(clock.instant(), java.time.ZoneOffset.UTC);
        for (var entry : sorted.entrySet()) {
            if (!stock.hasAvailableQuantity(tenantId, warehouseId, entry.getKey(), entry.getValue(), databaseNow)) {
                throw insufficientStock();
            }
        }
        UUID reservationId = UUID.randomUUID();
        reservations.insert(reservationId, tenantId, orderId, warehouseId, createdAt, expiresAt);
        reservations.insertLines(reservationId, tenantId, warehouseId, sorted);
        return new ReservationResult(reservationId, orderId, createdAt, expiresAt, State.ACTIVE);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TransitionResult release(UUID tenantId, UUID orderId) {
        Reservation reservation = requireReservation(tenantId, orderId);
        if (reservation.state() != State.ACTIVE) return result(orderId, reservation, false);
        Instant now = clock.instant();
        State finalState = now.isBefore(reservation.expiresAt()) ? State.RELEASED : State.EXPIRED;
        boolean changed = reservations.finalize(tenantId, reservation.id(), finalState);
        return new TransitionResult(orderId, changed ? finalState : reservation.state(), changed, reservation.expiresAt());
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TransitionResult commit(UUID tenantId, UUID orderId) {
        Reservation reservation = requireReservation(tenantId, orderId);
        if (reservation.state() != State.ACTIVE) throw expiredOrFinal(reservation);
        // Read time after waiting on the row lock; commit at expires_at is forbidden.
        Instant now = clock.instant();
        if (!now.isBefore(reservation.expiresAt())) throw expired();
        var lines = reservations.lines(tenantId, reservation.id());
        reservations.lockVariants(tenantId, lines.stream().map(line -> line.variantId()).toList());
        // Locking variants can wait; check the deadline again at the commit decision point.
        now = clock.instant();
        if (!now.isBefore(reservation.expiresAt())) throw expired();
        for (var line : lines) {
            if (!stock.subtractForCommit(tenantId, reservation.warehouseId(), line.variantId(), line.quantity())) {
                throw insufficientStock();
            }
        }
        reservations.finalize(tenantId, reservation.id(), State.COMMITTED);
        return new TransitionResult(orderId, State.COMMITTED, true, reservation.expiresAt());
    }

    /** Order-driven expiry candidate scan. Candidate is only a hint; the Order transition must lock Order first. */
    @Transactional(readOnly = true)
    public java.util.List<ExpiryCandidate> expiredCandidates(int limit) {
        if (limit < 1 || limit > 1000) throw badRequest("Expiry candidate limit must be from 1 to 1000");
        return reservations.expiredCandidates(clock.instant(), limit);
    }

    /** Call only after the caller has locked and validated the corresponding Order row. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TransitionResult expireLockedOrder(UUID tenantId, UUID orderId) {
        Reservation reservation = requireReservation(tenantId, orderId);
        if (reservation.state() != State.ACTIVE) return result(orderId, reservation, false);
        Instant now = clock.instant();
        if (now.isBefore(reservation.expiresAt())) return result(orderId, reservation, false);
        boolean changed = reservations.finalize(tenantId, reservation.id(), State.EXPIRED);
        return new TransitionResult(orderId, changed ? State.EXPIRED : reservation.state(), changed, reservation.expiresAt());
    }

    private Reservation requireReservation(UUID tenantId, UUID orderId) {
        if (tenantId == null || orderId == null) throw badRequest("Tenant and order are required");
        Reservation reservation = reservations.lock(tenantId, orderId);
        if (reservation == null) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Reservation not found");
        return reservation;
    }

    private static TransitionResult result(UUID orderId, Reservation reservation, boolean changed) {
        return new TransitionResult(orderId, reservation.state(), changed, reservation.expiresAt());
    }

    private static ApiException expired() {
        return new ApiException(HttpStatus.CONFLICT, "RESERVATION_EXPIRED", "Reservation has expired");
    }

    private static ApiException expiredOrFinal(Reservation reservation) {
        return new ApiException(HttpStatus.CONFLICT, reservation.state() == State.EXPIRED ? "RESERVATION_EXPIRED" : "RESERVATION_FINALIZED",
                "Reservation is expired or already finalized");
    }
    private static ApiException insufficientStock() { return new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock"); }
    private static ApiException badRequest(String message) { return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message); }
    private static ApiException conflict(String message) { return new ApiException(HttpStatus.CONFLICT, "RESERVATION_CONFLICT", message); }

    public record ReservationResult(UUID reservationId, UUID orderId, Instant createdAt, Instant expiresAt, State state) {}
    public record TransitionResult(UUID orderId, State state, boolean changed, Instant expiresAt) {}
}
