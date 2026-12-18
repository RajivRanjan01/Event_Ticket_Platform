package com.devTiro.Ticket.controller;

import com.devTiro.Ticket.domain.*;
import com.devTiro.Ticket.repositories.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.http.HttpStatus.*;

class TicketServiceTest {
    final EventRepository events = mock(EventRepository.class);
    final TypeRepository types = mock(TypeRepository.class);
    final TicketRepository tickets = mock(TicketRepository.class);
    final TicketService service = new TicketService(events,types,tickets);
    final UUID id = UUID.randomUUID(), user = UUID.randomUUID();
    final Event event = new Event();

    TicketServiceTest() {
        event.setId(id);
        event.setStatus(EventStatusEnum.PUBLISHED);
        event.setStart(LocalDateTime.now().plusDays(1));
        when(events.lock(id)).thenReturn(Optional.of(event));
    }

    @Test void rejectsOtherOwner() {
        event.setOrganiserId(UUID.randomUUID());
        assertEquals(FORBIDDEN,assertThrows(ResponseStatusException.class,()->service.stats(user,id)).getStatusCode());
    }

    @Test void lastSeat() {
        TicketType type = new TicketType();
        type.setEvent(event);
        type.setCapacity(1);
        when(types.eventFor(id)).thenReturn(Optional.of(id));
        when(types.findById(id)).thenReturn(Optional.of(type));
        when(tickets.save(any(Ticket.class))).thenAnswer(call -> call.getArgument(0));
        assertNotNull(service.purchase(user,id,"one").code());
        assertEquals(1,type.getSold());
        assertEquals(CONFLICT,assertThrows(ResponseStatusException.class,()->service.purchase(user,id,"two")).getStatusCode());
        verify(tickets).save(any(Ticket.class));
    }

    @Test void checkInOnce() {
        Ticket ticket = new Ticket();
        when(tickets.eventFor(id,null)).thenReturn(Optional.of(id));
        when(tickets.findById(id)).thenReturn(Optional.of(ticket));
        var scan = new Models.Scan(id,null);
        service.admit(user,scan);
        assertEquals(TicketStatusEnum.USED,ticket.getStatus());
        assertEquals(CONFLICT,assertThrows(ResponseStatusException.class,()->service.admit(user,scan)).getStatusCode());
    }
}
