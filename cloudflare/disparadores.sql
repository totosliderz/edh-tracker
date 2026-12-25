-- EDH Tracker · historial: copia de cada fila antes de editarla o borrarla.
-- Va después de cargar los datos (copiar.mjs lo pone al final de salida/carga.sql).
create trigger matches_log_update after update on matches begin
  insert into matches_history (op, "row") values ('UPDATE', json_object('id', OLD.id, 'played_on', OLD.played_on, 'turns', OLD.turns, 'duration_min', OLD.duration_min, 'winner', OLD.winner, 'seats', json(OLD.seats), 'note', OLD.note, 'deleted_at', OLD.deleted_at, 'created_at', OLD.created_at, 'updated_at', OLD.updated_at));
end;
create trigger matches_log_delete after delete on matches begin
  insert into matches_history (op, "row") values ('DELETE', json_object('id', OLD.id, 'played_on', OLD.played_on, 'turns', OLD.turns, 'duration_min', OLD.duration_min, 'winner', OLD.winner, 'seats', json(OLD.seats), 'note', OLD.note, 'deleted_at', OLD.deleted_at, 'created_at', OLD.created_at, 'updated_at', OLD.updated_at));
end;
create trigger decks_log_update after update on decks begin
  insert into decks_history (op, "row") values ('UPDATE', json_object('id', OLD.id, 'commander', OLD.commander, 'owner', OLD.owner, 'colors', OLD.colors, 'ub', OLD.ub, 'list_url', OLD.list_url, 'retired', OLD.retired, 'created_at', OLD.created_at));
end;
create trigger decks_log_delete after delete on decks begin
  insert into decks_history (op, "row") values ('DELETE', json_object('id', OLD.id, 'commander', OLD.commander, 'owner', OLD.owner, 'colors', OLD.colors, 'ub', OLD.ub, 'list_url', OLD.list_url, 'retired', OLD.retired, 'created_at', OLD.created_at));
end;
create trigger library_state_log_update after update on library_state begin
  insert into library_state_history (op, "row") values ('UPDATE', json_object('player', OLD.player, 'state', json(OLD.state), 'updated_at', OLD.updated_at));
end;
create trigger library_state_log_delete after delete on library_state begin
  insert into library_state_history (op, "row") values ('DELETE', json_object('player', OLD.player, 'state', json(OLD.state), 'updated_at', OLD.updated_at));
end;
create trigger wishlist_log_update after update on wishlist begin
  insert into wishlist_history (op, "row") values ('UPDATE', json_object('id', OLD.id, 'player', OLD.player, 'card', OLD.card, 'deck_id', OLD.deck_id, 'deck_name', OLD.deck_name, 'replaces', OLD.replaces, 'version', OLD.version, 'priority', OLD.priority, 'bought_at', OLD.bought_at, 'deleted_at', OLD.deleted_at, 'created_at', OLD.created_at));
end;
create trigger wishlist_log_delete after delete on wishlist begin
  insert into wishlist_history (op, "row") values ('DELETE', json_object('id', OLD.id, 'player', OLD.player, 'card', OLD.card, 'deck_id', OLD.deck_id, 'deck_name', OLD.deck_name, 'replaces', OLD.replaces, 'version', OLD.version, 'priority', OLD.priority, 'bought_at', OLD.bought_at, 'deleted_at', OLD.deleted_at, 'created_at', OLD.created_at));
end;
