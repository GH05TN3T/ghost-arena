Config = {}

-- Web de la arena (sin / al final)
Config.ApiUrl = 'https://arena.ghostdev.store'

-- La clave NO va aquí: ponla en server.cfg →  set arena_api_key "TU_CLAVE"
-- Debe ser la misma que el secreto ARENA_SERVER_KEY del Worker en Cloudflare.
Config.ApiKeyConvar = 'arena_api_key'

-- Cada cuánto se manda el ranking y los jugadores en vivo (segundos)
Config.SyncInterval = 60
-- Cada cuánto se miran los pedidos aprobados para entregar (segundos)
Config.DeliveryInterval = 30
-- Cuántos jugadores del ranking se mandan en cada sync (por puntos)
Config.TopPlayers = 300

-- Qué recibe el jugador al aprobarse su pedido:
--   'item'    → item de inventario (ox_inventory, qb-inventory o ESX)
--   'account' → dinero del framework (Qbox/QBCore: crypto, bank… · ESX: black_money, bank…)
--   'custom'  → tu propia función Config.CustomDeliver
Config.Delivery = {
    type = 'item',
    item = 'tokens',
    account = 'crypto',
}

-- Solo si type = 'custom'. Devuelve true si entregó.
-- Config.CustomDeliver = function(src, amount, order)
--     return exports.mi_script:AddTokens(src, amount)
-- end

-- Nombres de los resultados en ghostdev_pvp_history
Config.WinResults = { win = true }
Config.LossResults = { loss = true, lose = true, left = true }

Config.Messages = {
    delivered = 'Recibiste %s tokens de tu pedido #%s en la web. ¡Gracias por apoyar GHOST ARENA!',
    noSpace = 'Tu pedido #%s está listo pero no tienes espacio en el inventario. Haz espacio y te llega solo.',
}

Config.Debug = false
