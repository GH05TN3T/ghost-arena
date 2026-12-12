fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'ghostdev_arenaweb'
author 'GhostDev'
description 'GHOST ARENA ↔ arena.ghostdev.store: ranking, jugadores en vivo y entrega de tokens comprados en la web'
version '1.0.1'

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'config.lua',
    'server/bridge.lua',
    'server/main.lua',
}

dependencies {
    'oxmysql',
}
