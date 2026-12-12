import "dotenv/config";
import mongoose from "mongoose";
import Post from "./models/Post.js";
import { paginate } from "./utils/pagination.js";

await mongoose.connect(process.env.MONGO_URI);
const testCommunityId = new mongoose.Types.ObjectId();

try {
    // 1. Insert 6 sample posts with different times and scores
    const now = Date.now();
    await Post.insertMany([
        { title: "Post 1", author: testCommunityId, community: testCommunityId, score: 10, createdAt: new Date(now + 1000) },
        { title: "Post 2", author: testCommunityId, community: testCommunityId, score: 50, createdAt: new Date(now + 2000) },
        { title: "Post 3", author: testCommunityId, community: testCommunityId, score: 50, createdAt: new Date(now + 3000) },
        { title: "Post 4", author: testCommunityId, community: testCommunityId, score: 20, createdAt: new Date(now + 4000) },
        { title: "Post 5", author: testCommunityId, community: testCommunityId, score: 30, createdAt: new Date(now + 5000) },
        { title: "Post 6", author: testCommunityId, community: testCommunityId, score: 40, createdAt: new Date(now + 6000) },
    ]);

    const filter = { community: testCommunityId };
    const newSort = { createdAt: -1, _id: -1 };

    // 2. Get Page 1 (limit = 2)
    const page1 = await paginate(Post, filter, { limit: 2 }, { sort: newSort });
    console.log("Page 1 (New):", page1.items.map(p => p.title));
    console.log("Page 1 pagination:", page1.pagination);

    // 3. Get Page 2 using `after` from Page 1
    const page2 = await paginate(Post, filter, { limit: 2, after: page1.pagination.after }, { sort: newSort });
    console.log("\nPage 2 (New):", page2.items.map(p => p.title));
    console.log("Page 2 pagination:", page2.pagination);

    // 4. Go back to Page 1 using `before` from Page 2
    const backToPage1 = await paginate(Post, filter, { limit: 2, before: page2.pagination.before }, { sort: newSort });
    console.log("\nBack to Page 1:", backToPage1.items.map(p => p.title));

    // 5. Test Top sort (highest score first; ties broken by newest)
    const topSort = { score: -1, createdAt: -1, _id: -1 };
    const topPage1 = await paginate(Post, filter, { limit: 3 }, { sort: topSort });
    console.log("\nTop Page 1:", topPage1.items.map(p => `${p.title} (score: ${p.score})`));
} finally {
    // 6. Clean up the sample posts
    await Post.deleteMany({ community: testCommunityId });
    await mongoose.disconnect();
}