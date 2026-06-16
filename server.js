const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

let clients = []; // stores the 2 connected players

wss.on("connection", (ws) => {
  if (clients.length >= 2) {
    ws.send(JSON.stringify({ type: "error", msg: "Room is full!" }));
    ws.close();
    return;
  }

  clients.push(ws);
  const playerIndex = clients.length; // 1 or 2
  console.log(`Player ${playerIndex} connected`);

  ws.send(JSON.stringify({ type: "connected", player: playerIndex }));

  // Tell both players when the room is ready
  if (clients.length === 2) {
    clients.forEach((c) =>
      c.send(JSON.stringify({ type: "room_ready", msg: "Both players connected! Start chatting." }))
    );
  }

  ws.on("message", (data) => {
    const msg = JSON.parse(data);
    // Relay the message to the OTHER player
    clients.forEach((c) => {
      if (c !== ws && c.readyState === WebSocket.OPEN) {
        c.send(JSON.stringify({ type: "chat", from: playerIndex, text: msg.text }));
      }
    });
  });

  ws.on("close", () => {
    console.log(`Player ${playerIndex} disconnected`);
    clients = clients.filter((c) => c !== ws);
    // Notify remaining player
    clients.forEach((c) =>
      c.send(JSON.stringify({ type: "player_left", msg: "Other player disconnected." }))
    );
  });
});

console.log(`Chat server running on port ${PORT}`);