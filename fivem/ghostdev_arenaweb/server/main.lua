-- ghostdev_arenaweb · GHOST ARENA ↔ arena.ghostdev.store
--   · Manda el ranking de ghostdev_pvp y los jugadores en vivo a la web.
--   · Recoge los pedidos de tokens aprobados por el staff y los entrega in-game.

local API = Config.ApiUrl:gsub('/$', '')
local KEY = GetConvar(Config.ApiKeyConvar, '')
local delivering = {}   -- [orderId] = true mientras se procesa
local warnedSpace = {}  -- [orderId] = os.time() del último aviso de inventario lleno
local syncing = false

local function log(...)
    if Config.Debug then print('^3[ghostdev_arenaweb]^7', ...) end
end

local function warn(msg)
    print(('^1[ghostdev_arenaweb]^7 %s'):format(msg))
end

-- ============================================================
--  BASE DE DATOS LOCAL
-- ============================================================
CreateThread(function()
    -- Discord de cada personaje (para que el perfil web encuentre sus stats)
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `ghostdev_arenaweb_links` (
            `identifier` VARCHAR(64) NOT NULL,
            `discord` VARCHAR(32) NOT NULL,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`identifier`),
            KEY `discord` (`discord`)
        )
    ]])
    -- Pedidos ya entregados: evita entregar dos veces si la web no recibió la confirmación
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `ghostdev_arenaweb_deliveries` (
            `order_id` INT NOT NULL,
            `identifier` VARCHAR(64) NOT NULL,
            `discord` VARCHAR(32) NOT NULL,
            `tokens` INT NOT NULL,
            `confirmed` TINYINT NOT NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`order_id`)
        )
    ]])
end)

-- ============================================================
--  HTTP
-- ============================================================
local function request(method, path, payload, cb)
    if KEY == '' then
        warn(('falta la clave: añade  set %s "TU_CLAVE"  en server.cfg'):format(Config.ApiKeyConvar))
        if cb then cb(false) end
        return
    end
    PerformHttpRequest(API .. path, function(status, body)
        local data = body and body ~= '' and json.decode(body) or nil
        if status ~= 200 then
            if status == 401 then
                warn('la web rechazó la clave (401). Revisa arena_api_key y ARENA_SERVER_KEY en Cloudflare.')
            else
                log(method, path, 'HTTP', status, body)
            end
            if cb then cb(false, data, status) end
            return
        end
        if cb then cb(true, data, status) end
    end, method, payload and json.encode(payload) or '', {
        ['Content-Type'] = 'application/json',
        ['x-arena-key'] = KEY,
    })
end

-- ============================================================
--  JUGADORES ONLINE → links Discord
-- ============================================================
local function onlinePlayers()
    local list = {}
    for _, s in ipairs(GetPlayers()) do
        local src = tonumber(s)
        local identifier = Bridge.GetIdentifier(src)
        local discord = Bridge.GetDiscord(src)
        list[#list + 1] = { src = src, identifier = identifier, discord = discord }
        if identifier and discord then
            MySQL.insert('INSERT INTO ghostdev_arenaweb_links (identifier, discord) VALUES (?, ?) ON DUPLICATE KEY UPDATE discord = VALUES(discord)',
                { identifier, discord })
        end
    end
    return list
end

local function countInMatch(list)
    if GetResourceState('ghostdev_pvp') ~= 'started' then return 0 end
    local n = 0
    for _, p in ipairs(list) do
        local ok, res = pcall(function() return exports.ghostdev_pvp:IsInMatch(p.src) end)
        if ok and res then n = n + 1 end
    end
    return n
end

-- ============================================================
--  RANKING (ghostdev_pvp_players + ghostdev_pvp_history)
-- ============================================================
local function buildPlayers(online)
    local rows = MySQL.query.await([[
        SELECT p.identifier, p.name, p.points, p.xp, p.kills, p.deaths, p.wins, p.losses, p.matches, p.best_streak, l.discord
        FROM ghostdev_pvp_players p
        LEFT JOIN ghostdev_arenaweb_links l ON l.identifier = p.identifier
        WHERE p.matches > 0
        ORDER BY p.points DESC, p.wins DESC
        LIMIT ?
    ]], { Config.TopPlayers }) or {}

    -- Añade también a los que están conectados aunque no estén en el top (para su perfil web)
    local seen, extra = {}, {}
    for _, r in ipairs(rows) do seen[r.identifier] = true end
    for _, p in ipairs(online) do
        if p.identifier and not seen[p.identifier] then extra[#extra + 1] = p.identifier; seen[p.identifier] = true end
    end
    if #extra > 0 then
        local more = MySQL.query.await([[
            SELECT p.identifier, p.name, p.points, p.xp, p.kills, p.deaths, p.wins, p.losses, p.matches, p.best_streak, l.discord
            FROM ghostdev_pvp_players p
            LEFT JOIN ghostdev_arenaweb_links l ON l.identifier = p.identifier
            WHERE p.identifier IN (?)
        ]], { extra }) or {}
        for _, r in ipairs(more) do rows[#rows + 1] = r end
    end
    if #rows == 0 then return {} end

    -- Estadísticas por modo desde el historial
    local ids, byId = {}, {}
    for i, r in ipairs(rows) do
        ids[i] = r.identifier
        r.modes = {}
        byId[r.identifier] = r
    end
    local hist = MySQL.query.await([[
        SELECT identifier, mode, result, COUNT(*) AS n, SUM(points) AS points, SUM(kills) AS kills, SUM(deaths) AS deaths
        FROM ghostdev_pvp_history
        WHERE identifier IN (?)
        GROUP BY identifier, mode, result
    ]], { ids }) or {}
    for _, h in ipairs(hist) do
        local r = byId[h.identifier]
        if r then
            local m = r.modes[h.mode] or { points = 0, wins = 0, losses = 0, kills = 0, deaths = 0, matches = 0 }
            local n = tonumber(h.n) or 0
            m.points = m.points + (tonumber(h.points) or 0)
            m.kills = m.kills + (tonumber(h.kills) or 0)
            m.deaths = m.deaths + (tonumber(h.deaths) or 0)
            m.matches = m.matches + n
            if Config.WinResults[h.result] then m.wins = m.wins + n
            elseif Config.LossResults[h.result] then m.losses = m.losses + n end
            r.modes[h.mode] = m
        end
    end
    for _, r in ipairs(rows) do
        for _, m in pairs(r.modes) do if m.points < 0 then m.points = 0 end end
        if next(r.modes) == nil then r.modes = nil end
    end
    return rows
end

-- ============================================================
--  ENTREGA DE TOKENS
-- ============================================================
local function confirm(order, status, identifier, note)
    request('POST', '/api/server/delivered', { id = order.id, status = status, to = identifier, note = note }, function(ok, data)
        if ok and data and data.ok and status == 'delivered' then
            MySQL.update('UPDATE ghostdev_arenaweb_deliveries SET confirmed = 1 WHERE order_id = ?', { order.id })
        end
        delivering[order.id] = nil
    end)
end

local function handleDeliveries(list, online)
    if type(list) ~= 'table' or #list == 0 then return end
    online = online or onlinePlayers()
    local byDiscord = {}
    for _, p in ipairs(online) do
        if p.discord then byDiscord[p.discord] = p end
    end

    for _, order in ipairs(list) do
        local id = tonumber(order.id) and math.floor(tonumber(order.id)) or nil
        local amount = math.floor(tonumber(order.tokens) or 0)
        order.id = id
        if id and amount > 0 and not delivering[id] then
            -- ¿Ya se entregó antes y solo faltó confirmar?
            local done = MySQL.single.await('SELECT identifier FROM ghostdev_arenaweb_deliveries WHERE order_id = ?', { id })
            if done then
                delivering[id] = true
                confirm(order, 'delivered', done.identifier, 'reconfirmado')
            else
                local p = byDiscord[tostring(order.discord)]
                if p and p.identifier then
                    delivering[id] = true
                    local ok, why = Bridge.Deliver(p.src, amount, order)
                    if ok then
                        MySQL.insert.await('INSERT INTO ghostdev_arenaweb_deliveries (order_id, identifier, discord, tokens) VALUES (?, ?, ?, ?)',
                            { id, p.identifier, tostring(order.discord), amount })
                        Bridge.Notify(p.src, Config.Messages.delivered:format(amount, id), 'success')
                        print(('^2[ghostdev_arenaweb]^7 pedido #%s: %s tokens → %s (%s)'):format(id, amount, GetPlayerName(p.src) or p.src, p.identifier))
                        confirm(order, 'delivered', p.identifier)
                    elseif why == 'sin_espacio' then
                        -- Se queda aprobado; se reintenta en la siguiente vuelta (aviso como mucho cada 5 min)
                        if os.time() - (warnedSpace[id] or 0) >= 300 then
                            warnedSpace[id] = os.time()
                            Bridge.Notify(p.src, Config.Messages.noSpace:format(id), 'error')
                        end
                        delivering[id] = nil
                    else
                        warn(('pedido #%s no se pudo entregar: %s'):format(id, tostring(why)))
                        confirm(order, 'failed', p.identifier, tostring(why))
                    end
                else
                    log('pedido', id, 'esperando a que el jugador se conecte', order.discord)
                end
            end
        end
    end
end

local function pollDeliveries()
    request('GET', '/api/server/deliveries', nil, function(ok, data)
        if ok and data then CreateThread(function() handleDeliveries(data.deliveries) end) end
    end)
end

-- ============================================================
--  DIAGNÓSTICO DEL RANKING
-- ============================================================
local function rankingDiag()
    local d = {}
    local ok, err = pcall(function()
        d.tabla = MySQL.scalar.await("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'ghostdev_pvp_players'") or 0
        if d.tabla > 0 then
            d.jugadores = MySQL.scalar.await('SELECT COUNT(*) FROM ghostdev_pvp_players') or 0
            d.con_partidas = MySQL.scalar.await('SELECT COUNT(*) FROM ghostdev_pvp_players WHERE matches > 0') or 0
            d.con_puntos = MySQL.scalar.await('SELECT COUNT(*) FROM ghostdev_pvp_players WHERE points > 0') or 0
        end
        d.historial = MySQL.scalar.await("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'ghostdev_pvp_history'") or 0
        if d.historial > 0 then d.partidas = MySQL.scalar.await('SELECT COUNT(*) FROM ghostdev_pvp_history') or 0 end
        d.links = MySQL.scalar.await('SELECT COUNT(*) FROM ghostdev_arenaweb_links') or 0
        d.pvp = GetResourceState('ghostdev_pvp')
    end)
    if not ok then d.error = tostring(err) end
    return d
end

-- ============================================================
--  SYNC
-- ============================================================
local function sync()
    if syncing then return end
    syncing = true
    CreateThread(function()
    local online = onlinePlayers()
    local ok, players = pcall(buildPlayers, online)
    local diag = rankingDiag()
    if not ok then
        warn('no se pudo leer ghostdev_pvp: ' .. tostring(players))
        diag.build_error = tostring(players)
        players = {}
    end
    diag.enviados = #players
    local payload = {
        live = {
            players = #online,
            max = GetConvarInt('sv_maxclients', 48),
            inMatch = countInMatch(online),
            hostname = GetConvar('sv_projectName', GetConvar('sv_hostname', 'GHOST ARENA')),
        },
        players = players,
        diag = diag,
    }
    request('POST', '/api/server/sync', payload, function(success, data)
        syncing = false
        if success and data then
            log('sync ok:', data.saved, 'jugadores ·', #(data.deliveries or {}), 'entregas')
            CreateThread(function() handleDeliveries(data.deliveries, online) end)
        end
    end)
    end)
end

CreateThread(function()
    Wait(8000)
    if KEY == '' then
        warn(('falta la clave: añade  set %s "TU_CLAVE"  en server.cfg (la misma que ARENA_SERVER_KEY en Cloudflare)'):format(Config.ApiKeyConvar))
    end
    while true do
        sync()
        Wait(Config.SyncInterval * 1000)
    end
end)

CreateThread(function()
    Wait(20000)
    while true do
        Wait(Config.DeliveryInterval * 1000)
        pollDeliveries()
    end
end)

-- Al cargar personaje, revisa si tiene pedidos esperando
local function soonFor(src)
    SetTimeout(15000, function()
        if GetPlayerName(src) then pollDeliveries() end
    end)
end
AddEventHandler('QBCore:Server:OnPlayerLoaded', function() soonFor(source) end)
AddEventHandler('qbx_core:server:playerLoaded', function(p) soonFor(p and p.PlayerData and p.PlayerData.source or source) end)
AddEventHandler('esx:playerLoaded', function(src) soonFor(src) end)

AddEventHandler('onResourceStop', function(res)
    if res == GetCurrentResourceName() then
        request('POST', '/api/server/offline', {})
    end
end)

RegisterCommand('arenaweb', function(src, args)
    if src ~= 0 then return end
    local sub = args[1] or 'sync'
    if sub == 'sync' then
        print('^3[ghostdev_arenaweb]^7 sincronizando…')
        sync()
    elseif sub == 'ranking' then
        CreateThread(function()
            local d = rankingDiag()
            print('^3[ghostdev_arenaweb]^7 ranking:', json.encode(d))
            if (d.tabla or 0) == 0 then print('^1  No existe la tabla ghostdev_pvp_players en esta base de datos.^7')
            elseif (d.con_partidas or 0) == 0 then print('^3  La tabla existe pero nadie ha terminado una partida (matches = 0). El ranking solo muestra jugadores con partidas.^7') end
        end)
    elseif sub == 'entregas' then
        pollDeliveries()
    elseif sub == 'test' then
        request('GET', '/api/server/deliveries', nil, function(ok, data, status)
            print(ok and '^2[ghostdev_arenaweb]^7 conexión OK con ' .. API or ('^1[ghostdev_arenaweb]^7 fallo HTTP ' .. tostring(status)))
        end)
    else
        print('uso: arenaweb sync | ranking | entregas | test')
    end
end, true)
