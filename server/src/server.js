import app from './app.js';
const PORT = process.env.PORT || 3000;

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Error starting server: ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`Rusty Krabs is running on port ${PORT}`);
  }
});