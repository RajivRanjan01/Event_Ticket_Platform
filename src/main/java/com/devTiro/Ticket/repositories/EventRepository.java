package com.devTiro.Ticket.repositories;

import com.devTiro.Ticket.domain.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface EventRepository extends JpaRepository<Event, UUID> {
    Page<Event> findByStatusAndNameContainingIgnoreCase(EventStatusEnum status, String q, Pageable page);
    Page<Event> findByOrganiserId(UUID owner, Pageable page);

    @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e where e.id = :id")
    Optional<Event> lock(UUID id);
}
