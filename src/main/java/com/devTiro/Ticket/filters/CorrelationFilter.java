package com.devTiro.Ticket.filters;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.slf4j.*;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.UUID;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CorrelationFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        String id = req.getHeader("Correlation-ID");
        if (id == null || !id.matches("[a-zA-Z0-9._-]{1,80}")) id = UUID.randomUUID().toString();
        res.setHeader("Correlation-ID",id);
        try (var ignored = MDC.putCloseable("cid",id)) {
            chain.doFilter(req,res);
            LoggerFactory.getLogger(getClass()).info("{} {} {}", req.getMethod(), req.getRequestURI(), res.getStatus());
        }
    }
}
