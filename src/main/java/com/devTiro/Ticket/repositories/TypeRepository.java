package com.devTiro.Ticket.repositories;

import com.devTiro.Ticket.domain.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface TypeRepository extends JpaRepository<TicketType, UUID> {
    @Query("select t.event.id from TicketType t where t.id = :id")
    Optional<UUID> eventFor(UUID id);
}
