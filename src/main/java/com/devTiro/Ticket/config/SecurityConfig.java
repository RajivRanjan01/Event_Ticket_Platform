package com.devTiro.Ticket.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
import java.util.*;
import static org.springframework.http.HttpStatus.*;

@Configuration
@SecurityScheme(name="Bearer", type=SecuritySchemeType.HTTP, scheme="bearer", bearerFormat="JWT")
public class SecurityConfig {
    private void collect(Object access, Set<String> roles) {
        if (access instanceof Map<?,?> map && map.get("roles") instanceof List<?> names)
            for (Object name : names)
                if (name instanceof String role) roles.add(role);
    }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, ObjectMapper json) throws Exception {
        var converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Set<String> roles = new HashSet<>();
            collect(jwt.getClaim("realm_access"), roles);
            if (jwt.getClaim("resource_access") instanceof Map<?,?> clients)
                collect(clients.get("ticket-api"), roles);
            return roles.stream().<org.springframework.security.core.GrantedAuthority>map(
                    role -> new SimpleGrantedAuthority("ROLE_" + role)).toList();
        });
        return http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/published-events/**", "/actuator/health", "/swagger-ui/**",
                        "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .requestMatchers("/api/v1/events/**").hasRole("ORGANIZER")
                .requestMatchers("/api/v1/tickets/**").hasRole("ATTENDEE")
                .requestMatchers("/api/v1/check-ins/**").hasRole("STAFF")
                .anyRequest().denyAll())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(converter))
                .authenticationEntryPoint((req,res,ex) -> {
                    res.setHeader("WWW-Authenticate","Bearer");
                    Errors.write(json,req,res,UNAUTHORIZED);
                })
                .accessDeniedHandler((req,res,ex) -> Errors.write(json,req,res,FORBIDDEN)))
            .build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        var config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173","http://localhost:3000"));
        config.setAllowedMethods(List.of("GET","POST","PUT","DELETE","OPTIONS","PATCH"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Correlation-ID"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
