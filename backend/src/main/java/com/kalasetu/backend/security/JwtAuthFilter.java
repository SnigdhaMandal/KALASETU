package com.kalasetu.backend.security;

import com.kalasetu.backend.entity.Role;
import com.kalasetu.backend.exception.UnauthorizedException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;

@Component
@Order(Ordered.LOWEST_PRECEDENCE - 10)
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtAuthFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        String method = request.getMethod();

        boolean requiresAuth = isProtectedEndpoint(method, path);
        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            try {
                AuthenticatedUser user = jwtService.parseAndValidate(token);
                request.setAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE, user);
            } catch (UnauthorizedException ex) {
                if (requiresAuth) {
                    writeError(response, HttpStatus.UNAUTHORIZED, ex.getMessage());
                    return;
                }
            }
        } else if (requiresAuth) {
            writeError(response, HttpStatus.UNAUTHORIZED, "Please log in to continue.");
            return;
        }

        if (requiresSellerRole(method, path)) {
            AuthenticatedUser user = (AuthenticatedUser) request.getAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE);
            if (user == null || (user.role() != Role.SELLER && user.role() != Role.ADMIN)) {
                writeError(response, HttpStatus.FORBIDDEN, "Only artist/seller accounts can manage products or auctions.");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean isProtectedEndpoint(String method, String path) {
        if (path.equals("/api/users/me")
                || path.startsWith("/api/saved-products")
                || path.startsWith("/api/dashboard")) {
            return true;
        }
        if (HttpMethod.POST.matches(method)) {
            return path.equals("/api/products")
                    || path.equals("/api/auctions")
                    || (path.startsWith("/api/auctions/") && path.endsWith("/cancel"))
                    || path.equals("/api/bids")
                    || path.equals("/api/uploads");
        }
        if (HttpMethod.PUT.matches(method) || HttpMethod.DELETE.matches(method)) {
            return path.startsWith("/api/products");
        }
        return false;
    }

    private boolean requiresSellerRole(String method, String path) {
        if (path.equals("/api/dashboard/seller")) {
            return true;
        }
        if (HttpMethod.POST.matches(method)) {
            return path.equals("/api/products")
                    || path.equals("/api/auctions")
                    || (path.startsWith("/api/auctions/") && path.endsWith("/cancel"))
                    || path.equals("/api/uploads");
        }
        if (HttpMethod.PUT.matches(method) || HttpMethod.DELETE.matches(method)) {
            return path.startsWith("/api/products");
        }
        return false;
    }

    private void writeError(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String safeMessage = message.replace("\"", "\\\"");
        String body = "{\"timestamp\":\"" + LocalDateTime.now() + "\","
                + "\"status\":" + status.value() + ","
                + "\"error\":\"" + status.getReasonPhrase() + "\","
                + "\"message\":\"" + safeMessage + "\"}";
        response.getWriter().write(body);
    }
}
