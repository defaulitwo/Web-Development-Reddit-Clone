import mongoose from "mongoose";


const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const decode = (str) => {
    try { return JSON.parse(Buffer.from(str, "base64url").toString()); }
    catch { return null; }
};

export async function paginate(Model, filter = {}, queryParams = {}, options = {}) {
    const limit = Math.min(100, Math.max(1, parseInt(queryParams.limit, 10) || 25));
    const { after, before } = queryParams;


    const sort = options.sort || { createdAt: -1, _id: -1 };
    const isBefore = Boolean(before);
    const cursor = decode(after || before);


    let cursorFilter = {};
    if (cursor?._id) {
        const id = new mongoose.Types.ObjectId(cursor._id);
        const date = cursor.createdAt ? new Date(cursor.createdAt) : null;

        if ("score" in sort && cursor.score !== undefined) {

            const op = isBefore ? "$gt" : "$lt";
            const dateOp = (sort.createdAt === 1) !== isBefore ? "$gt" : "$lt";
            cursorFilter = {
                $or: [
                    { score: { [op]: cursor.score } },
                    { score: cursor.score, createdAt: { [dateOp]: date } },
                    { score: cursor.score, createdAt: date, _id: { [op]: id } },
                ],
            };
        } else {

            const op = (sort.createdAt === 1) !== isBefore ? "$gt" : "$lt";
            cursorFilter = { _id: { [op]: id } };
        }
    }


    const activeSort = isBefore
        ? Object.fromEntries(Object.entries(sort).map(([k, v]) => [k, v === 1 ? -1 : 1]))
        : sort;

    let query = Model.find({ ...filter, ...cursorFilter })
        .sort(activeSort)
        .limit(limit + 1);

    if (options.select) query = query.select(options.select);
    if (options.populate) query = query.populate(options.populate);

    const items = await query;


    const hasMore = items.length > limit;
    if (hasMore) items.pop();
    if (isBefore) items.reverse();

    const makeCursor = (doc) => doc ? encode({ score: doc.score, createdAt: doc.createdAt, _id: doc._id }) : null;

    return {
        items,
        pagination: {
            limit,
            after: (isBefore ? items.length > 0 : hasMore) ? makeCursor(items.at(-1)) : null,
            before: (isBefore ? hasMore : Boolean(after && items.length)) ? makeCursor(items[0]) : null,
            hasNextPage: isBefore ? items.length > 0 : hasMore,
        },
    };
}