# ahoy




$npm init -y

$npm install noisejs express socket.io-client

$npm install --save three

npm install --save-dev vite

## Audio controls

During gameplay, use `=` / `-` for master volume, `]` / `[` for music volume,
`.` / `,` for sound effects volume, `M` to mute, and `P` to pause or resume audio.


|| 


$node server.js 

## Multiplayer lobbies

The server owns in-memory lobbies. Players can create, join by six-character code,
leave, and start a match as host; waiting lobbies hold up to eight players.
Disconnects remove players and promote a new host when needed. Running matches use
one shared 60 Hz headless boat simulation scheduler; lobbies and matches are lost
when the server restarts. Client input transport and state replication are not connected yet.

All gameplay comes from these injected components, systems, and resources from the games import.
The overall goal of this archetecture was strict adhearence to the DRY principal as well as creating a framework that would trivialize modifications and extendtions.
I stove towards this for a few weeks while thinking about how adding new features on the game layer can be done without having to worry of the domino effect of implications on the engine for game changes
The process of working through this then created an explosion of reusablilty that eventually lead me to creating a modular game agnostic engine.

It was not somthing that I had set out to do. I wanted to make games, but the discovery that emerged from this gardener style of design, implementation, and redesign that scratched my creative + academic itch.
I learned more along the way here of what makes good software Archetecture by rengineer from monolith to systems that help themselves and when to create meaningful self imposed limitations and bounderies that do not constrain potential but insead act as guide rails for an ever growing tree of complexity that grows linearly with features and whos progress time taken scaling with feature size can better be predicted and
The test and retest of what really makes reusable software and most importenty lean when to ask why and when to walk back on overengineering as pointed out by my friend

I have created the Ship of Theseus of programs captained by Sisyphus where I imagine he is happy in his endless voyage.




