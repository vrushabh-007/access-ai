package com.unacores.aigateway.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * Serves the statically-exported Next.js frontend (built with `output: 'export'`) directly
 * from ai-gateway, so the whole system is one deployable artifact.
 *
 * The Next export pre-renders every route to its own {route}/index.html (via
 * `trailingSlash: true` in next.config.mjs), so most requests resolve to a real file with no
 * special handling needed. This resolver only adds two things on top of that:
 *   1. A request for "/admin/plugins" (no trailing slash) still finds
 *      "admin/plugins/index.html", so bookmarks/typed URLs work the same as in-app navigation.
 *   2. Requests are explicitly checked against real, existing files/pre-rendered routes only.
 *      Real API 404s under /v1/** or /health are never swallowed by this resolver, since
 *      Spring's annotated @RequestMapping controllers are matched before this resource
 *      handler runs at all - this resolver only ever sees requests no controller claimed. The
 *      explicit prefix check below is a second, defense-in-depth guard against that same class
 *      of bug, not the primary mechanism preventing it.
 */
@Configuration
public class StaticFrontendConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        // Never let this resolver handle API paths, even defensively - a
                        // mistyped /v1/... call should 404 as JSON via GlobalExceptionHandler,
                        // not silently return the frontend's index.html.
                        if (resourcePath.startsWith("v1/") || resourcePath.equals("health")) {
                            return null;
                        }

                        Resource requestedResource = location.createRelative(resourcePath);
                        if (requestedResource.exists() && requestedResource.isReadable()) {
                            return requestedResource;
                        }

                        // "/admin/plugins" -> "admin/plugins/index.html" (no trailing slash case)
                        String withIndex = resourcePath.isEmpty()
                                ? "index.html"
                                : resourcePath + "/index.html";
                        Resource indexInDir = location.createRelative(withIndex);
                        if (indexInDir.exists() && indexInDir.isReadable()) {
                            return indexInDir;
                        }

                        // Truly unknown path (e.g. a stale bookmark to a removed route) -
                        // fall back to the exported 404 page rather than a bare Spring error page.
                        Resource notFoundPage = new ClassPathResource("/static/404.html");
                        if (notFoundPage.exists()) {
                            return notFoundPage;
                        }

                        return null;
                    }
                });
    }
}
