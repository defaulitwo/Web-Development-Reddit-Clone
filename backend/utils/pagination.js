export async function paginate(Model, filter = {}, queryParams = {}, options = {}) {
    const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(queryParams.limit, 10) || 10));
    const skip = (page - 1) * limit;
    let query = Model.find(filter)
        .sort(options.sort || { createdAt: -1 })
        .skip(skip)
        .limit(limit);
    if (options.select) {
        query = query.select(options.select);
    }
    if (options.populate) {
        query = query.populate(options.populate);
    }
    const [items, total] = await Promise.all([
        query,
        Model.countDocuments(filter),
    ]);
    return {
        items,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
        },
    };
}