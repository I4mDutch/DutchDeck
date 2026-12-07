import streamDeck, { LogLevel } from "@elgato/streamdeck";
import { Usage5h, Usage7d } from "./actions/usage-action";
import { Tasks } from "./actions/tasks-action";

streamDeck.logger.setLevel(LogLevel.INFO);
streamDeck.actions.registerAction(new Tasks());
streamDeck.actions.registerAction(new Usage5h());
streamDeck.actions.registerAction(new Usage7d());
streamDeck.connect();
