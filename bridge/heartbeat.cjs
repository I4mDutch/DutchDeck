// Shared by the bridges: records that a bridge ran, so the keys and doctor can explain empty states.
const fs = require("fs"), os = require("os"), path = require("path");
const FILE = process.env.DUTCHDECK_STATUS_FILE || path.join(os.homedir(), ".claude", "dutchdeck", "status.json");
module.exports = function heartbeat(patch) {
	try {
		fs.mkdirSync(path.dirname(FILE), { recursive: true });
		let s = {}; try { s = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch {}
		Object.assign(s, patch);
		const tmp = FILE + "." + process.pid;
		fs.writeFileSync(tmp, JSON.stringify(s)); fs.renameSync(tmp, FILE);
	} catch {}
};
module.exports.FILE = FILE;
