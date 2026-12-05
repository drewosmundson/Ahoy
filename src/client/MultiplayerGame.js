import { Template } from "./GameFiles/Template.js";
import { AudioControlSystem } from "./GameFiles/Systems/AudioControlSystem.js";
import { CameraSystem } from "./GameFiles/Systems/CameraSystem.js";
import { MovementSystem } from "./GameFiles/Systems/MovementSystem.js";
import { MultiplayerInitSystem } from "./GameFiles/Systems/MultiplayerInitSystem.js";
import { MultiplayerInputSystem } from "./GameFiles/Systems/MultiplayerInputSystem.js";
import { RemoteInterpolationSystem } from "./GameFiles/Systems/RemoteInterpolationSystem.js";

export function createMultiplayerGame(matchState) {
    class MatchInputSystem extends MultiplayerInputSystem {
        constructor(components) {
            super(components, matchState);
        }
    }

    class MatchInterpolationSystem extends RemoteInterpolationSystem {
        constructor(components) {
            super(components, matchState);
        }
    }

    return {
        ...Template,
        SimulationSystems: [
            MultiplayerInitSystem,
            MatchInputSystem,
            MovementSystem,
            AudioControlSystem,
        ],
        FrameSystems: [CameraSystem, MatchInterpolationSystem],
    };
}
