const Ticket = require("../models/Ticket");

exports.getStats = async (req, res, next) => {
  try {
    const [statusCounts, channelCounts, resolution] = await Promise.all([
      Ticket.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Ticket.aggregate([
        { $group: { _id: "$channel", count: { $sum: 1 } } },
        { $lookup: { from: "channels", localField: "_id", foreignField: "_id", as: "channel" } },
        { $unwind: { path: "$channel", preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, name: { $ifNull: ["$channel.name", "Deleted channel"] }, count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Ticket.aggregate([
        { $match: { resolvedAt: { $ne: null } } },
        { $group: { _id: null, averageMs: { $avg: { $subtract: ["$resolvedAt", "$createdAt"] } } } },
      ]),
    ]);
    const statuses = ["Open", "In Progress", "Resolved", "Closed"].map((status) => ({
      status,
      count: statusCounts.find((item) => item._id === status)?.count || 0,
    }));
    res.json({
      total: statuses.reduce((sum, item) => sum + item.count, 0),
      statuses,
      channels: channelCounts,
      averageResolutionHours: resolution[0] ? resolution[0].averageMs / 3600000 : 0,
    });
  } catch (err) {
    next(err);
  }
};