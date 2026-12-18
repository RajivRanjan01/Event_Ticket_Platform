package com.devTiro.Ticket.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.*;
import org.slf4j.MDC;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.*;
import java.io.IOException;
import java.time.Instant;
import java.util.*;

@RestControllerAdvice
public class Errors {
    record Problem(Instant timestamp, int status, String error, String message, String path,
                   Map<String,String> fieldErrors, String correlationId) {}

    static Problem problem(HttpServletRequest req, HttpStatus status, String message, Map<String,String> fields) {
        return new Problem(Instant.now(), status.value(), status.getReasonPhrase(), message,
                req.getRequestURI(), fields, MDC.get("cid"));
    }

    static void write(ObjectMapper json, HttpServletRequest req, HttpServletResponse res, HttpStatus status)
            throws IOException {
        res.setStatus(status.value());
        res.setContentType("application/json");
        json.writeValue(res.getOutputStream(), problem(req,status,status.getReasonPhrase(),Map.of()));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Problem> handle(Exception ex, HttpServletRequest req) {
        var status = HttpStatus.INTERNAL_SERVER_ERROR;
        String message = "Unexpected server error";
        Map<String,String> fields = new TreeMap<>();
        if (ex instanceof MethodArgumentNotValidException invalid) {
            status = HttpStatus.BAD_REQUEST;
            message = "Validation failed";
            invalid.getBindingResult().getFieldErrors().forEach(f -> fields.put(f.getField(),f.getDefaultMessage()));
        } else if (ex instanceof ResponseStatusException response) {
            status = HttpStatus.valueOf(response.getStatusCode().value());
            message = response.getReason();
        } else if (ex instanceof DataIntegrityViolationException || ex instanceof ConcurrencyFailureException) {
            status = HttpStatus.CONFLICT;
            message = "Conflicting update or duplicate key";
        } else if (ex instanceof org.springframework.web.ErrorResponse response) {
            status = HttpStatus.valueOf(response.getStatusCode().value());
            message = status.getReasonPhrase();
        } else if (ex instanceof org.springframework.http.converter.HttpMessageNotReadableException
                || ex instanceof org.springframework.beans.TypeMismatchException
                || ex instanceof org.springframework.data.mapping.PropertyReferenceException) {
            status = HttpStatus.BAD_REQUEST;
            message = "Invalid request";
        } else {
            org.slf4j.LoggerFactory.getLogger(Errors.class).error("Request failed",ex);
        }
        return ResponseEntity.status(status).body(problem(req,status,message,fields));
    }
}
