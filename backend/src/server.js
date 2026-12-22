const app = require('./app');
const db = require('./db');

const PORT = Number(process.env.PORT || 5000);

db.init()
  .then(() => {
    app.listen(PORT, () => console.log(`Backend API listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
