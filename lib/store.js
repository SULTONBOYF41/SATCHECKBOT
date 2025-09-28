// lib/store.js
const { Redis } = require('@upstash/redis');

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

if (!url || !/^https:\/\//.test(url)) {
    console.error('❌ UPSTASH_REDIS_REST_URL noto‘g‘ri yoki yo‘q. Upstash > REST URL ni https bilan kiriting.');
    process.exit(1);
}
if (!token) {
    console.error('❌ UPSTASH_REDIS_REST_TOKEN yo‘q. Upstash > REST TOKEN ni kiriting.');
    process.exit(1);
}

const redis = new Redis({ url, token });

const kMember = (id) => `member:${id}`;
const kActiveSet = `members:active`;

async function upsertMember(user_id, data) {
    await redis.hset(kMember(user_id), data);
    if (data.status === 'active') await redis.sadd(kActiveSet, user_id);
}

async function patchMember(user_id, patch) {
    await redis.hset(kMember(user_id), patch);
    if (patch.status) {
        if (patch.status === 'active') await redis.sadd(kActiveSet, user_id);
        else await redis.srem(kActiveSet, user_id);
    }
}

async function getMember(user_id) {
    const obj = await redis.hgetall(kMember(user_id));
    if (!obj || Object.keys(obj).length === 0) return null;
    if (obj.granted_at) obj.granted_at = Number(obj.granted_at);
    if (obj.last_check) obj.last_check = Number(obj.last_check);
    return obj;
}

async function listActiveUserIds() {
    const ids = await redis.smembers(kActiveSet);
    return ids.map(Number).filter(Boolean);
}

module.exports = { upsertMember, patchMember, getMember, listActiveUserIds };
