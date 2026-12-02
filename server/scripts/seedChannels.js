const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Channel = require("../models/Channel");

const channels = [
  {
    name: "Admissions",
    description: "Help for applicants and parents with the admissions process.",
    issueTypes: [
      "Required documents",
      "Eligibility",
      "Application status",
      "Admission deadlines",
      "Course and seat availability",
      "Document verification",
      "Migration or transfer certificates",
    ],
    raisedBy: ["New applicants", "Parents"],
    handledBy: ["Admissions office staff"],
    extraFields: [
      { key: "applicationNumber", label: "Application number" },
      { key: "courseAppliedFor", label: "Course applied for" },
    ],
  },
  {
    name: "Fees",
    description: "Questions about fee payments, receipts, scholarships, refunds, and installments.",
    issueTypes: [
      "Fee payment failed",
      "Fee receipt not generated",
      "Wrong fee amount",
      "Scholarship status",
      "Refund requests",
      "Late fee waiver",
      "Installment requests",
    ],
    raisedBy: ["Students", "Parents"],
    handledBy: ["Accounts / fee section"],
    extraFields: [
      { key: "rollNumber", label: "Roll number" },
      { key: "transactionId", label: "Transaction ID" },
      { key: "amount", label: "Amount", type: "number" },
    ],
  },
  {
    name: "Exams",
    description: "Support for exam timetables, hall tickets, results, marks, and exam registrations.",
    issueTypes: [
      "Hall ticket errors",
      "Exam timetable clash",
      "Result not showing",
      "Wrong marks",
      "Revaluation and re-totalling",
      "Supplementary exam registration",
    ],
    raisedBy: ["Students"],
    handledBy: ["Examination cell"],
    extraFields: [
      { key: "rollNumber", label: "Roll number" },
      { key: "subjectCode", label: "Subject code" },
      { key: "semester", label: "Semester" },
    ],
  },
  {
    name: "Hostel",
    description: "Help with hostel facilities, room allocation, maintenance, and student concerns.",
    issueTypes: [
      "Water or electricity problems",
      "Room allotment or change",
      "Mess food complaints",
      "Cleaning and maintenance",
      "Roommate issues",
      "Leave or gate pass",
    ],
    raisedBy: ["Hostel students"],
    handledBy: ["Hostel warden", "Maintenance staff"],
    extraFields: [
      { key: "hostelBlock", label: "Hostel block" },
      { key: "roomNumber", label: "Room number" },
    ],
  },
  {
    name: "IT / Wi-Fi",
    description: "Technical help for campus Wi-Fi, accounts, college email, labs, and software access.",
    issueTypes: [
      "Campus Wi-Fi not connecting",
      "Student portal login failure",
      "Forgotten password",
      "College email problems",
      "Lab computer faults",
      "Software or licence access",
    ],
    raisedBy: ["Students", "Faculty"],
    handledBy: ["IT department"],
    extraFields: [
      { key: "deviceType", label: "Device type" },
      { key: "location", label: "Location (block or lab)" },
    ],
  },
];

async function seedChannels() {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/channel_support";
  await mongoose.connect(uri);
  for (const channel of channels) {
    const { name, ...metadata } = channel;
    await Channel.updateOne(
      { name },
      { $set: metadata, $setOnInsert: { name } },
      { upsert: true, runValidators: true }
    );
    console.log(`Seeded channel: ${channel.name}`);
  }
}

seedChannels()
  .catch((err) => {
    console.error("Could not seed support channels:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
