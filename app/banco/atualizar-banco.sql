-- Mudancas feitas depois que o banco ja existia. Pode rodar mais de uma vez: nao apaga nada.
-- No Neon: SQL Editor > cole > Run. No computador roda sozinho.

-- Endereco do evento, informado em cada pedido com entrega
ALTER TABLE reserva ADD COLUMN IF NOT EXISTS endereco_entrega VARCHAR(300);
