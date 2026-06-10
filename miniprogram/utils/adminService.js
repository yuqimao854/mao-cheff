const { isAdminLoggedIn } = require("./adminAuth");

function isAdmin() {
  return isAdminLoggedIn();
}

module.exports = {
  isAdmin,
};
