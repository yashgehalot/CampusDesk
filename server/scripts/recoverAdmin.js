const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");

function ask(question, { secret = false } = {}) {
  return new Promise((resolve, reject) => {
    if (secret && !process.stdin.isTTY) {
      reject(new Error("A terminal is required to enter the new password securely."));
      return;
    }

    process.stdout.write(question);
    if (secret) process.stdin.setRawMode(true);
    process.stdin.resume();

    let answer = "";
    const finish = (error) => {
      process.stdin.removeListener("data", onData);
      if (secret) process.stdin.setRawMode(false);
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(answer);
    };

    const onData = (chunk) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          if (answer.length) {
            answer = answer.slice(0, -1);
            if (secret) process.stdout.write("\b \b");
          }
          continue;
        }
        answer += character;
        if (secret) process.stdout.write("*");
        else process.stdout.write(character);
      }
    };

    process.stdin.on("data", onData);
  });
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing. Configure server/.env before running recovery.");
  }

  const backupConfirmation = await ask(
    "Create/verify a current MongoDB backup before continuing. Type BACKUP to confirm: "
  );
  if (backupConfirmation !== "BACKUP") {
    throw new Error("Recovery cancelled; no database changes were made.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const admins = await User.find({ role: "admin" }).select("name email createdAt").sort({ createdAt: 1 });
  if (!admins.length) {
    throw new Error("No admin account was found. No changes were made.");
  }

  let selectedAdmin = admins[0];
  if (admins.length > 1) {
    console.log("Admin accounts:");
    admins.forEach((admin, index) => {
      console.log(`${index + 1}. ${admin.name} <${admin.email}>`);
    });
    const selection = Number(await ask("Choose the account number to recover: "));
    if (!Number.isInteger(selection) || selection < 1 || selection > admins.length) {
      throw new Error("Invalid selection. No changes were made.");
    }
    selectedAdmin = admins[selection - 1];
  } else {
    console.log(`Recovering ${selectedAdmin.name} <${selectedAdmin.email}>.`);
  }

  const name = (await ask("New admin name: ")).trim();
  const email = (await ask("New admin email: ")).trim().toLowerCase();
  const password = await ask("New admin password (minimum 6 characters): ", { secret: true });
  const passwordConfirmation = await ask("Confirm new admin password: ", { secret: true });

  if (!name || !email || !email.includes("@")) {
    throw new Error("A name and valid email address are required. No changes were made.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters. No changes were made.");
  }
  if (password !== passwordConfirmation) {
    throw new Error("Passwords do not match. No changes were made.");
  }

  console.log(`\nThis will replace the login details for ${selectedAdmin.email} with ${email}.`);
  console.log("The admin record and its existing ticket references will be preserved.");
  if ((await ask("Type RESET to apply this change: ")) !== "RESET") {
    throw new Error("Recovery cancelled; no database changes were made.");
  }

  const admin = await User.findOne({ _id: selectedAdmin._id, role: "admin" }).select(
    "+passwordResetToken +passwordResetExpires +passwordResetSentAt"
  );
  if (!admin) {
    throw new Error("The selected admin account changed during recovery. No changes were made.");
  }

  admin.name = name;
  admin.email = email;
  admin.password = password;
  admin.passwordResetToken = undefined;
  admin.passwordResetExpires = undefined;
  admin.passwordResetSentAt = undefined;
  await admin.save();

  console.log("Admin login updated. Sign in using the new email and password.");
}

main()
  .catch((error) => {
    console.error(`Admin recovery failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
