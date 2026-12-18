import express from "express";
import { quranAudioRouter } from "./src/modules/quran-audio.js";
const a = express(); a.use("/", quranAudioRouter); a.listen(4111, () => console.log("listening"));
