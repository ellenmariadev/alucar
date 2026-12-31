import "dotenv/config";
import { createApp } from "./app.js";

const app = createApp();
const port = Number(process.env.PORT ?? 3333);
const nodeEnv = process.env.NODE_ENV ?? "development";

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port} (${nodeEnv})`);
});
