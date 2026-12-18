package com.devTiro.Ticket.repositories;

import com.devTiro.Ticket.domain.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface TicketRepository extends JpaRepository<Ticket, UUID> {
    Optional<Ticket> findByPurchaserIdAndRequestKey(UUID buyer, String key);
    Page<Ticket> findByPurchaserId(UUID buyer, Pageable page);
    Optional<Ticket> findByIdAndPurchaserId(UUID id, UUID buyer);

    @Query("select t.ticketType.event.id from Ticket t where t.validationCode = :code or t.id = :id")
    Optional<UUID> eventFor(UUID id, UUID code);

    Optional<Ticket> findByValidationCode(UUID code);

    @Query("select sum(t.price) from Ticket t where t.ticketType.event.id = :id")
    java.math.BigDecimal gross(UUID id);
}
