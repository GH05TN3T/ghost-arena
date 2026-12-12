-- Puente de framework: mismo criterio de identificador que ghostdev_pvp
Bridge = {}

local framework = 'standalone'
local QBCore, ESX

CreateThread(function()
    if GetResourceState('qbx_core') == 'started' then
        framework = 'qbx'
    elseif GetResourceState('qb-core') == 'started' then
        framework = 'qb'
        QBCore = exports['qb-core']:GetCoreObject()
    elseif GetResourceState('es_extended') == 'started' then
        framework = 'esx'
        ESX = exports.es_extended:getSharedObject()
    end
    print(('^3[ghostdev_arenaweb]^7 framework: ^2%s^7'):format(framework))
end)

local function hasOx() return GetResourceState('ox_inventory') == 'started' end

local function getPlayer(src)
    if framework == 'qbx' then return exports.qbx_core:GetPlayer(src) end
    if framework == 'qb' then return QBCore.Functions.GetPlayer(src) end
    if framework == 'esx' then return ESX.GetPlayerFromId(src) end
end

local function license(src)
    for _, id in ipairs(GetPlayerIdentifiers(src)) do
        if id:find('license:') then return id end
    end
end

-- Identificador con el que ghostdev_pvp guarda al jugador
function Bridge.GetIdentifier(src)
    if framework == 'qbx' or framework == 'qb' then
        local p = getPlayer(src)
        return p and p.PlayerData.citizenid or nil
    elseif framework == 'esx' then
        local p = getPlayer(src)
        return p and p.identifier or nil
    end
    return license(src)
end

function Bridge.GetDiscord(src)
    local id = GetPlayerIdentifierByType(src, 'discord')
    if id then return (id:gsub('^discord:', '')) end
    for _, v in ipairs(GetPlayerIdentifiers(src)) do
        if v:find('^discord:') then return (v:gsub('^discord:', '')) end
    end
end

-- Entrega los tokens. Devuelve ok, motivo
function Bridge.Deliver(src, amount, order)
    local d = Config.Delivery
    if d.type == 'custom' then
        if type(Config.CustomDeliver) ~= 'function' then return false, 'falta Config.CustomDeliver' end
        local ok, res = pcall(Config.CustomDeliver, src, amount, order)
        return ok and res == true, ok and 'custom devolvió false' or tostring(res)
    end

    if d.type == 'account' then
        local p = getPlayer(src)
        if not p then return false, 'jugador sin personaje cargado' end
        if framework == 'qbx' then
            return exports.qbx_core:AddMoney(src, d.account, amount, 'ghostarena-web') ~= false, 'qbx AddMoney'
        elseif framework == 'qb' then
            return p.Functions.AddMoney(d.account, amount, 'ghostarena-web') ~= false, 'qb AddMoney'
        elseif framework == 'esx' then
            p.addAccountMoney(d.account, amount, 'ghostarena-web')
            return true
        end
        return false, 'sin framework para cuentas'
    end

    -- item
    if hasOx() then
        if not exports.ox_inventory:CanCarryItem(src, d.item, amount) then return false, 'sin_espacio' end
        local ok = exports.ox_inventory:AddItem(src, d.item, amount)
        return ok and true or false, 'ox_inventory AddItem'
    end
    local p = getPlayer(src)
    if not p then return false, 'jugador sin personaje cargado' end
    if framework == 'qb' or framework == 'qbx' then
        return p.Functions.AddItem(d.item, amount) ~= false, 'qb AddItem'
    elseif framework == 'esx' then
        p.addInventoryItem(d.item, amount)
        return true
    end
    return false, 'sin inventario compatible'
end

function Bridge.Notify(src, msg, kind)
    if GetResourceState('ox_lib') == 'started' then
        TriggerClientEvent('ox_lib:notify', src, { title = 'GHOST ARENA', description = msg, type = kind or 'success', duration = 9000 })
    elseif framework == 'qb' or framework == 'qbx' then
        TriggerClientEvent('QBCore:Notify', src, msg, kind or 'success', 9000)
    elseif framework == 'esx' then
        TriggerClientEvent('esx:showNotification', src, msg)
    else
        TriggerClientEvent('chat:addMessage', src, { args = { 'GHOST ARENA', msg } })
    end
end
