package com.dagantara.backend.common.api;

/** Stable, versioned HTTP route prefixes. */
public final class ApiRoutes {
    public static final String V1 = "/api/v1";
    public static final String STORE_SETTINGS_API = V1 + "/store-settings";
    public static final String STORE_SETTINGS_PAGE = "/admin/store-settings";
    public static final String STOREFRONT_LOGO = V1 + "/storefront/logo";
    public static final String STOREFRONT_IDENTITY = V1 + "/storefront/identity";
    public static final String STOREFRONT_API_PRODUCTS = V1 + "/storefront/products";
    public static final String STOREFRONT_CART = V1 + "/storefront/cart";
    public static final String STOREFRONT_CART_ITEM = STOREFRONT_CART + "/items/{variantId}";
    public static final String STOREFRONT_CHECKOUT = V1 + "/storefront/checkout";
    public static final String STOREFRONT_PAGE_PRODUCTS = "/products";
    public static final String STOREFRONT_SHOP = "/{shopSlug:[a-z0-9][a-z0-9-]{0,62}}";
    // A provisioned shop can be named "products".
    public static final String STOREFRONT_PAGE_PRODUCT_ID = "/{productId:[0-9a-fA-F-]{36}}";

    private ApiRoutes() {
    }
}
