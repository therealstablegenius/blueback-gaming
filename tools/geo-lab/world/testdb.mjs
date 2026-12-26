import {PGlite} from '@electric-sql/pglite'
import {postgis} from '@electric-sql/pglite-postgis'
import {PGLiteSocketServer} from '@electric-sql/pglite-socket'
import fs from 'node:fs'
const db=await PGlite.create({extensions:{postgis}})
await db.exec(fs.readFileSync('schema.sql','utf8'))
const server=new PGLiteSocketServer({db,host:'127.0.0.1',port:55439,maxConnections:8})
await server.start()
console.log('ready')
