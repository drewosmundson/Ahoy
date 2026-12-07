// ---- Imports ----
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Implement once domain aquired
// const io = new Server(server, {cors: { origin: ['https://ahoy.io'] }});

server.on('error', (err) => {
    console.error('HTTP SERVER ERROR');
    console.error(err);
    process.exit(1);
});

// Start server
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Serve static files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '../../public')));
app.use('/client', express.static(path.join(__dirname, '../client')));
app.use('/shared', express.static(path.join(__dirname, '../shared')));

const userManager = new userManager(io) 


function validateSocket(socket){
    if (activeSockets.get(socket)) {
        return false;
    }

    // check not spamming
    // if (){}
    return true
}



io.on('connection', (socket) => {
    if (!validateSocket(socket)) {
        return
    } 
    userManager.newUser(socket)

    console.log('Client connected:', socket.id);
});





function setUpSocketListeners(socket) {

    socket.on('disconnect', () => console.log('Client left:', socket.id));

    socket.on("CreateLobby", () => {
        
    })

    //socket.on("",{})

    //socket.on("",{})
}


