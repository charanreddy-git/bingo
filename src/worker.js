// Submission queue worker is no longer needed.
// All submissions are judged synchronously in api.js.
function startWorker() {
  console.log("[Worker] Queue worker disabled — submissions are judged inline.");
}

module.exports = { startWorker };
