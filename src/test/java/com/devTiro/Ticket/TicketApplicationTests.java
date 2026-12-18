package com.devTiro.Ticket;

import com.devTiro.Ticket.controller.TicketService;
import com.fasterxml.jackson.databind.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;
import static com.devTiro.Ticket.controller.Models.*;
import static com.devTiro.Ticket.domain.EventStatusEnum.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TicketApplicationTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired TicketService service;
    final UUID owner = UUID.randomUUID(), buyer = UUID.randomUUID();
    final String events = "/api/v1/events", tickets = "/api/v1/tickets";
    final EventInput input = new EventInput("Concert","Hall",LocalDateTime.now().plusDays(5),
            LocalDateTime.now().plusDays(6),null,null);

    RequestPostProcessor as(UUID who, String role) {
        return jwt().jwt(j -> j.subject(who.toString())).authorities(new SimpleGrantedAuthority("ROLE_"+role));
    }

    @Test void accessAndValidation() throws Exception {
        mvc.perform(get(events).header("Correlation-ID","trace-42")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.correlationId").value("trace-42"));
        mvc.perform(get(events).with(as(buyer,"ATTENDEE"))).andExpect(status().isForbidden());
        mvc.perform(post(events).with(as(owner,"ORGANIZER")).contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.name").exists());
        var response = mvc.perform(post(events).with(as(owner,"ORGANIZER")).contentType("application/json")
                .content(json.writeValueAsString(input))).andExpect(status().isCreated()).andReturn().getResponse();
        String id = json.readTree(response.getContentAsString()).get("id").asText();
        mvc.perform(get("/api/v1/published-events/"+id)).andExpect(status().isNotFound());
        mvc.perform(get(events+"/"+id+"/stats").with(as(buyer,"ORGANIZER"))).andExpect(status().isForbidden());
        mvc.perform(post(events+"/"+id+"/publish").with(as(owner,"ORGANIZER"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/published-events/"+id)).andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andExpect(jsonPath("$.components.securitySchemes.Bearer").exists());
    }

    TypeView setup(int capacity) {
        var event = service.save(owner,null,input);
        var type = service.price(owner,event.id(),null,new TypeInput("Balcony",BigDecimal.TEN,capacity));
        service.transition(owner,event.id(),PUBLISHED);
        return type;
    }

    JsonNode buy(UUID type, String key) throws Exception {
        var response = mvc.perform(post(tickets).with(as(buyer,"ATTENDEE")).header("Idempotency-Key",key)
                .contentType("application/json").content(json.writeValueAsString(new Purchase(type))))
                .andExpect(status().isCreated()).andReturn().getResponse();
        return json.readTree(response.getContentAsString());
    }

    @Test void replayAndAdmission() throws Exception {
        var type = setup(1);
        var ticket = buy(type.id(),"retry");
        assertEquals(ticket,buy(type.id(),"retry"));
        assertEquals(1,service.stats(owner,UUID.fromString(ticket.get("eventId").asText())).sold());
        mvc.perform(get(tickets+"/"+ticket.get("id").asText()).with(as(owner,"ATTENDEE")))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/check-ins").with(as(owner,"STAFF")).contentType("application/json")
                .content("{\"code\":"+ticket.get("code")+"}")).andExpect(status().isNoContent());
        mvc.perform(post("/api/v1/check-ins").with(as(owner,"STAFF")).contentType("application/json")
                .content("{\"ticketId\":"+ticket.get("id")+"}")).andExpect(status().isConflict());
    }

    @Test void cancelledEventRejectsAdmission() throws Exception {
        var ticket = service.purchase(buyer,setup(1).id(),"cancel");
        service.transition(owner,ticket.eventId(),CANCELLED);
        mvc.perform(post("/api/v1/check-ins").with(as(owner,"STAFF")).contentType("application/json")
                .content(json.writeValueAsString(new Scan(null,ticket.code())))).andExpect(status().isConflict());
    }

    @Test void simultaneousRetriesAndScans() throws Exception {
        var type = setup(2);
        var gate = new CyclicBarrier(4);
        try (var pool = Executors.newFixedThreadPool(4)) {
            Callable<TicketView> retry = () -> {
                gate.await(15,TimeUnit.SECONDS);
                return service.purchase(buyer,type.id(),"replay");
            };
            var bookings = pool.invokeAll(Collections.nCopies(4,retry));
            var ticket = bookings.getFirst().get();
            for (var result : bookings) assertEquals(ticket.id(),result.get().id());
            assertEquals(1,service.stats(owner,ticket.eventId()).sold());

            Callable<Integer> scan = () -> {
                gate.await(15,TimeUnit.SECONDS);
                return mvc.perform(post("/api/v1/check-ins").with(as(owner,"STAFF"))
                        .contentType("application/json").content(json.writeValueAsString(new Scan(null,ticket.code()))))
                        .andReturn().getResponse().getStatus();
            };
            List<Integer> codes = new ArrayList<>();
            for (var response : pool.invokeAll(Collections.nCopies(4,scan))) codes.add(response.get());
            assertEquals(1,Collections.frequency(codes,204));
            assertEquals(3,Collections.frequency(codes,409));
        }
    }

    @Test void concurrentBuyers() throws Exception {
        var type = setup(2);
        var gate = new CyclicBarrier(8);
        try (var executor = Executors.newFixedThreadPool(8)) {
            List<Future<Integer>> results = new ArrayList<>();
            for (int i=0;i<8;i++) {
                results.add(executor.submit(() -> {
                    gate.await(10,TimeUnit.SECONDS);
                    return mvc.perform(post(tickets).with(as(UUID.randomUUID(),"ATTENDEE"))
                            .header("Idempotency-Key","first").contentType("application/json")
                            .content(json.writeValueAsString(new Purchase(type.id()))))
                            .andReturn().getResponse().getStatus();
                }));
            }
            List<Integer> codes = new ArrayList<>();
            for (var result : results) codes.add(result.get(30,TimeUnit.SECONDS));
            assertEquals(2,Collections.frequency(codes,201));
            assertEquals(6,Collections.frequency(codes,409));
            var event = service.mine(owner,org.springframework.data.domain.Pageable.unpaged()).getContent().getFirst();
            assertEquals(0,event.ticketTypes().getFirst().remaining());
            assertEquals(2,service.stats(owner,event.id()).sold());
        }
    }
}
