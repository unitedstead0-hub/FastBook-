import React, { useRef, useState } from 'react';
import {
  Heart,
  ImagePlus,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Language, SocialPost, UserProfile } from '../types';

interface SocialPostFeedProps {
  user: UserProfile;
  posts: SocialPost[];
  lang: Language;
  onUserUpdate: (user: UserProfile) => void;
  onPostsUpdate: (posts: SocialPost[]) => void;
  onToast: (msg: string) => void;
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unsupported'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatShortTime(iso: string, lang: Language): string {
  try {
    const diffMin = Math.max(1, Math.floor((Date.now() - Date.parse(iso)) / 60000));
    if (diffMin < 60) {
      return lang === 'bn' ? `${diffMin} মি. আগে` : `${diffMin}m ago`;
    }
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) {
      return lang === 'bn' ? `${diffHr} ঘণ্টা আগে` : `${diffHr}h ago`;
    }
    return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export const SocialPostFeed: React.FC<SocialPostFeedProps> = ({
  user,
  posts,
  lang,
  onUserUpdate,
  onPostsUpdate,
  onToast,
}) => {
  const [postText, setPostText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [busyLoveId, setBusyLoveId] = useState<string | null>(null);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [sendingCommentId, setSendingCommentId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      onToast(lang === 'bn' ? 'শুধু JPG, PNG বা WebP ছবি দিন' : 'Please pick JPG, PNG, or WebP');
      return;
    }
    try {
      const compressed = await resizeImageToDataUrl(file);
      if (compressed.length > 400_000) {
        onToast(lang === 'bn' ? 'ছবির সাইজ কিছুটা বড়, ছোট ছবি দিন' : 'Image is too large');
        return;
      }
      setImagePreview(compressed);
    } catch {
      onToast(lang === 'bn' ? 'ছবি লোড করা যায়নি' : 'Failed to load image');
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim() && !imagePreview) {
      onToast(
        lang === 'bn'
          ? 'পোস্টের লেখা অথবা ছবি/লোগো যোগ করুন'
          : 'Write something or attach a logo/photo'
      );
      return;
    }
    setPublishing(true);
    try {
      const res = await apiRequest<{ post: SocialPost; posts: SocialPost[] }>('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          text: postText.trim(),
          imageUrl: imagePreview,
        }),
      });
      onPostsUpdate(res.posts);
      setPostText('');
      setImagePreview(null);
      onToast(lang === 'bn' ? 'আপনার পোস্ট প্রকাশিত হয়েছে!' : 'Your post is live!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setPublishing(false);
    }
  };

  const handleLovePost = async (post: SocialPost) => {
    if (post.authorId === user.id) {
      onToast(
        lang === 'bn'
          ? 'নিজের পোস্টে লাভ রিয়াকশন দিয়ে বোনাস নেওয়া যাবে না'
          : 'You cannot earn a love bonus on your own post'
      );
      return;
    }
    if (post.lovedBy.includes(user.id)) return;

    setBusyLoveId(post.id);
    try {
      const res = await apiRequest<{ user: UserProfile; post: SocialPost; reward: number }>(
        `/api/posts/${encodeURIComponent(post.id)}/love`,
        { method: 'POST' }
      );
      onUserUpdate(res.user);
      onPostsUpdate(posts.map((p) => (p.id === res.post.id ? res.post : p)));
      onToast(
        lang === 'bn'
          ? `লাভ রিয়াকশন বোনাস ❣️ +${res.reward.toFixed(2)} ৳ মেটা ইনকামে যোগ হয়েছে!`
          : `Love bonus ❣️ +${res.reward.toFixed(2)} BDT added to Meta Income!`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyLoveId(null);
    }
  };

  const handleSendComment = async (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    setSendingCommentId(postId);
    try {
      const res = await apiRequest<{ post: SocialPost }>(
        `/api/posts/${encodeURIComponent(postId)}/comment`,
        {
          method: 'POST',
          body: JSON.stringify({ text }),
        }
      );
      onPostsUpdate(posts.map((p) => (p.id === res.post.id ? res.post : p)));
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setSendingCommentId(null);
    }
  };

  const handleSharePost = async (post: SocialPost) => {
    const shareUrl = `${window.location.origin}/?ref=${encodeURIComponent(user.referralCode)}&post=${encodeURIComponent(post.id)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    try {
      const res = await apiRequest<{ post: SocialPost }>(
        `/api/posts/${encodeURIComponent(post.id)}/share`,
        { method: 'POST' }
      );
      onPostsUpdate(posts.map((p) => (p.id === res.post.id ? res.post : p)));
    } catch {
      // Clipboard copy already succeeded
    }
    onToast(
      lang === 'bn'
        ? 'পোস্ট শেয়ার লিংক কপি করা হয়েছে!'
        : 'Post share link copied!'
    );
  };

  return (
    <section className="space-y-3.5 pt-1">
      {/* Section Header */}
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h3 className="text-[15px] font-bold text-slate-900">
            {lang === 'bn' ? 'FastBook লোগো ও সোশ্যাল পোস্ট' : 'FastBook Social Posts'}
          </h3>
          <p className="text-[11px] text-slate-500">
            {lang === 'bn'
              ? 'পোস্ট করুন · অন্যদের পোস্টে Love ❣️ দিলে পাবেন ০.২০ ৳ (কমেন্ট ও শেয়ার ফ্রি)'
              : 'Post photos/logos · Earn 0.20 BDT per Love ❣️ (Comment & Share)'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold font-mono-num shrink-0">
          <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
          <span>{lang === 'bn' ? 'Love = ০.২০ ৳' : 'Love = 0.20 BDT'}</span>
        </span>
      </div>

      {/* Create Post Card */}
      <form
        onSubmit={handleCreatePost}
        className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.04)] space-y-3"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0D6753] to-[#156AE3] text-white font-bold text-sm flex items-center justify-center shrink-0">
            {user.fullName.slice(0, 1).toUpperCase()}
          </div>
          <textarea
            rows={2}
            maxLength={500}
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'এখানে আপনার পোস্ট লিখুন বা লোগো/ছবি আপলোড করুন...'
                : 'Write a post or upload a logo/photo...'
            }
            className="flex-1 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0D6753] resize-none"
          />
        </div>

        {imagePreview && (
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full max-h-60 object-contain mx-auto"
            />
            <button
              type="button"
              onClick={() => setImagePreview(null)}
              aria-label="Remove image"
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleSelectImage}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition min-h-[40px]"
          >
            <ImagePlus className="w-4 h-4 text-[#0D6753]" />
            <span>{lang === 'bn' ? 'লোগো / ছবি দিন' : 'Add Logo / Photo'}</span>
          </button>

          <button
            type="submit"
            disabled={publishing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#156AE3] hover:bg-[#125BC4] disabled:opacity-60 text-white text-xs font-bold shadow-xs transition min-h-[40px]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {publishing ? '...' : lang === 'bn' ? 'পোস্ট করুন' : 'Publish Post'}
            </span>
          </button>
        </div>
      </form>

      {/* Posts List */}
      <div className="space-y-3">
        {posts.map((post) => {
          const postLovedBy = Array.isArray(post.lovedBy)
            ? post.lovedBy
            : Array.isArray((post as any).likedBy)
            ? (post as any).likedBy
            : [];
          const loved = postLovedBy.includes(user.id);
          const isOwn = post.authorId === user.id;
          const isCommentOpen = Boolean(openComments[post.id]);
          const isSeedLogo =
            post.imageUrl === '/assets/aistudio/Screenshot_20261214-012937_fa3579d0.png';

          return (
            <article
              key={post.id}
              className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.04)] overflow-hidden"
            >
              {/* Post Header */}
              <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-[#0D6753] font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                    {post.authorAvatarUrl ? (
                      <img src={post.authorAvatarUrl} alt={post.authorName} className="w-full h-full object-cover" />
                    ) : (
                      post.authorName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {post.authorName}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {post.authorLevel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {formatShortTime(post.createdAt, lang)}
                    </p>
                  </div>
                </div>

                {!isOwn && (
                  <span
                    className={`text-[11px] font-bold font-mono-num px-2.5 py-1 rounded-full shrink-0 ${
                      loved
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                    }`}
                  >
                    {loved
                      ? lang === 'bn'
                        ? '০.২০ ৳ প্রাপ্ত'
                        : '0.20 BDT Earned'
                      : lang === 'bn'
                      ? 'Love ❣️ +০.২০ ৳'
                      : 'Love +0.20 BDT'}
                  </span>
                )}
              </div>

              {/* Post Body */}
              {post.text && (
                <p className="px-4 pb-3 text-[13.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {post.text}
                </p>
              )}

              {post.imageUrl && (
                <div className="px-4 pb-3">
                  {isSeedLogo ? (
                    <div className="w-48 h-48 mx-auto rounded-2xl overflow-hidden bg-[#141414] shadow-sm">
                      <img
                        src={post.imageUrl}
                        alt={post.authorName}
                        className="w-full h-full object-cover object-[50%_38%] scale-[1.18]"
                      />
                    </div>
                  ) : (
                    <img
                      src={post.imageUrl}
                      alt={post.authorName}
                      className="w-full max-h-72 object-cover rounded-2xl border border-slate-100 bg-slate-50"
                    />
                  )}
                </div>
              )}

              {/* Stats Strip */}
              <div className="px-4 py-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {postLovedBy.length} {lang === 'bn' ? 'লাভ ❣️' : 'Loves'}
                </span>
                <div className="flex items-center gap-3">
                  <span>
                    {post.comments.length} {lang === 'bn' ? 'কমেন্ট' : 'Comments'}
                  </span>
                  <span>
                    {post.shareCount} {lang === 'bn' ? 'শেয়ার' : 'Shares'}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Love ❣️ (0.20 BDT) | Comment | Share */}
              <div className="px-2 py-1.5 border-t border-slate-100 grid grid-cols-3 gap-1">
                <button
                  type="button"
                  disabled={busyLoveId === post.id || loved || isOwn}
                  onClick={() => handleLovePost(post)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition min-h-[40px] ${
                    loved
                      ? 'bg-rose-50 text-rose-600'
                      : isOwn
                      ? 'text-slate-400 cursor-default'
                      : 'text-slate-700 hover:bg-rose-50 hover:text-rose-600'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${loved ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
                  <span>
                    {loved
                      ? lang === 'bn'
                        ? 'লাভড ❣️'
                        : 'Loved ❣️'
                      : isOwn
                      ? lang === 'bn'
                        ? 'লাভ ❣️'
                        : 'Love ❣️'
                      : lang === 'bn'
                      ? 'Love ❣️ (০.২০৳)'
                      : 'Love ❣️ (0.20)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                  }
                  className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition min-h-[40px] ${
                    isCommentOpen
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'কমেন্ট' : 'Comment'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSharePost(post)}
                  className="py-2 px-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 flex items-center justify-center gap-1.5 transition min-h-[40px]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'শেয়ার' : 'Share'}</span>
                </button>
              </div>

              {/* Comments Drawer */}
              {isCommentOpen && (
                <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-100 space-y-2.5">
                  {post.comments.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-1">
                      {lang === 'bn' ? 'এখনো কোনো কমেন্ট নেই। প্রথম কমেন্ট করুন!' : 'No comments yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {post.comments.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="bg-white rounded-xl px-3 py-2 border border-slate-200/60"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-emerald-100 text-[#0D6753] font-bold text-[10px] flex items-center justify-center overflow-hidden shrink-0">
                                {cmt.authorAvatarUrl ? (
                                  <img src={cmt.authorAvatarUrl} alt={cmt.authorName} className="w-full h-full object-cover" />
                                ) : (
                                  cmt.authorName.slice(0, 1).toUpperCase()
                                )}
                              </div>
                              <span className="text-xs font-bold text-slate-800 truncate">
                                {cmt.authorName}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatShortTime(cmt.createdAt, lang)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 mt-1 pl-8">{cmt.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      maxLength={250}
                      value={commentInputs[post.id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSendComment(post.id);
                        }
                      }}
                      placeholder={lang === 'bn' ? 'কমেন্ট লিখুন...' : 'Write a comment...'}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0D6753]"
                    />
                    <button
                      type="button"
                      disabled={sendingCommentId === post.id}
                      onClick={() => handleSendComment(post.id)}
                      className="px-3 py-2 rounded-xl bg-[#0D6753] hover:bg-[#095041] text-white text-xs font-bold shrink-0"
                    >
                      {sendingCommentId === post.id ? '...' : lang === 'bn' ? 'পাঠান' : 'Send'}
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
