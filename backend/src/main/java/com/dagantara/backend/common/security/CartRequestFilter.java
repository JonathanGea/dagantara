package com.dagantara.backend.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.cors.CorsUtils;
import org.springframework.web.filter.OncePerRequestFilter;

final class CartRequestFilter extends OncePerRequestFilter {
    private final RequestMatcher routes;
    private final RequestMatcher mutations;
    private final SecurityErrorHandler errors;

    CartRequestFilter(RequestMatcher routes, RequestMatcher mutations, SecurityErrorHandler errors) {
        this.routes = routes;
        this.mutations = mutations;
        this.errors = errors;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !routes.matches(request);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        if (mutations.matches(request) && !sameOriginOrNonBrowser(request)) {
            errors.handle(request, response, new AccessDeniedException("Cross-origin cart mutation"));
            return;
        }
        chain.doFilter(request, response);
    }

    private static boolean sameOriginOrNonBrowser(HttpServletRequest request) {
        String fetchSite = request.getHeader("Sec-Fetch-Site");
        if (fetchSite != null && !"same-origin".equals(fetchSite)) {
            return false;
        }
        try {
            return !CorsUtils.isCorsRequest(request);
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
