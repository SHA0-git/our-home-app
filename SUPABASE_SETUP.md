# Supabase 手动同步设置

这个 PWA 可以放在 GitHub Pages 上。GitHub Pages 负责显示网页，Supabase 负责保存你和 TA 共同的小家数据。

## 1. 创建 Supabase 项目

1. 打开 https://supabase.com 并登录。
2. New project。
3. 记住 Project URL 和 anon public key。
   - Project URL 在 Project Settings -> API。
   - anon public key 也在 Project Settings -> API。

## 2. 创建同步表

进入 Supabase 左侧 SQL Editor，运行：

```sql
create table if not exists public.life_wall_spaces (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.life_wall_spaces enable row level security;

drop policy if exists "public read life wall spaces" on public.life_wall_spaces;
drop policy if exists "public upsert life wall spaces" on public.life_wall_spaces;

create policy "public read life wall spaces"
on public.life_wall_spaces
for select
to anon
using (true);

create policy "public upsert life wall spaces"
on public.life_wall_spaces
for insert
to anon
with check (true);

create policy "public update life wall spaces"
on public.life_wall_spaces
for update
to anon
using (true)
with check (true);
```

## 3. 在 App 里连接

1. 打开「主人和小狗的小家」。
2. 点右上角「链接」。
3. 填入 Supabase Project URL。
4. 填入 Supabase anon key。
5. 点「生成空间码」，或者两个人约定一个空间码。
6. 点「保存同步设置」。

## 4. 怎么同步

- 你添加/删除/修改后，点「上传到云端」。
- TA 打开 App 后，点「从云端刷新」。
- TA 改完内容后，也点「上传到云端」。你再点「从云端刷新」。

这是手动同步，不是实时同步。实时同步需要进一步接登录、权限和数据库实时监听。