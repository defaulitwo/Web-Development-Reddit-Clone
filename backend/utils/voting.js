import Vote from "../models/Vote.js";

export async function applyVote(Model, targetType, id, userId, value) {
  if (!(await Model.exists({ _id: id }))) return null;

  const key = { user: userId, targetType, target: id };

  let oldVote;
  if (value === 0) {
    oldVote = await Vote.findOneAndDelete(key);
  } else {
    oldVote = await Vote.findOneAndUpdate(
      key,
      { value },
      { upsert: true, returnDocument: "before" }
    );
  }

let oldValue = 0;
if (oldVote !== null) {
  oldValue = oldVote.value;
}
const scoreChange = value - oldValue;
  return Model.findByIdAndUpdate(
    id,
    { $inc: { score: scoreChange } },
    { returnDocument: "after", projection: { score: 1 } }
  );
}