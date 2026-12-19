/* 纸条和灵感使用相同的讨论串。只显示服务端返回的署名。 */
window.LabWall = {
  create({ S, esc, fmt, icon, iconBtn, showModal, closeModal, render, toast, confirmDialog }) {
    const topic = '科研脑洞';
    const mine = p => S.isOnline() ? p.is_mine : p.created_by === S.currentUser().id;
    const ownComment = c => S.isOnline() ? c.can_delete : c.author_id === S.currentUser().id;
    const route = p => '/api/wall/' + encodeURIComponent(p.id);
    function tools(post) {
      const key = 'data-id="' + esc(post.id) + '"';
      return '<span class="note-actions">' +
        (post.edited_at ? '<small>已编辑</small>' : '') +
        (mine(post) ? '<button type="button" data-action="wall-edit" ' + key + '>编辑</button>' : '') +
        (mine(post) || S.can('manage') ? iconBtn('trash', '删除纸条', 'data-action="wall-delete" ' + key) : '') + '</span>';
    }
    function link(post) {
      return '<button type="button" class="discuss-link" data-action="wall-discuss" data-id="' + esc(post.id) + '">' +
        icon('chat', 15) + ' 讨论' + (post.comments && post.comments.length ? ' · ' + post.comments.length : '') + '</button>';
    }
    function edit(post) {
      if (!mine(post)) return;
      showModal('<form id="wall-edit-form" class="modal-form" data-id="' + esc(post.id) + '">' +
        '<div class="modal-head"><h3>编辑纸条</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body"><label class="field"><span>内容</span><textarea rows="6" required maxlength="2000" name="content">' +
        esc(post.content) + '</textarea><small class="field-hint">保留原来的' + (post.anonymous ? '匿名' : '实名') +
        '署名、回应和讨论。</small></label></div><div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button>' +
        '<button class="btn btn-primary" type="submit">保存修改</button></div></form>');
    }
    function commentHtml(post) {
      const comments = post.comments || [];
      const targets = new Map(comments.map(c => [c.id, c]));
      return comments.map(c => {
        const parent = targets.get(c.reply_to);
        const key = ' data-id="' + esc(post.id) + '" data-comment="' + esc(c.id) + '"';
        return '<article class="wall-response"><div><strong>' + esc(c.display_name) + '</strong> · ' + esc(fmt(c.created_at)) +
          '<button class="link" type="button" data-action="wall-reply"' + key + '>回复</button>' +
          (ownComment(c) ? '<button type="button" class="link" data-action="wall-remove-reply"' + key + '>删除</button>' : '') + '</div>' +
          (c.reply_to ? '<blockquote>' + (parent ? esc(parent.display_name) + '：' + esc(parent.content.slice(0, 100)) : '原评论已删除') + '</blockquote>' : '') +
          '<p>' + esc(c.content) + '</p></article>';
      }).join('') || '<p class="small muted">还没人讨论，来聊聊你的想法。</p>';
    }
    function thread(post) {
      showModal('<div class="modal-head"><h3>' + (post.category === topic ? '灵感讨论' : '纸条讨论') + '</h3>' +
        iconBtn('close', '关闭', 'data-action="close-modal"') + '</div><div class="modal-body discussion">' +
        '<div class="thread-note"><strong>' + esc(post.display_author) + '</strong><p>' + esc(post.content) + '</p></div>' +
        '<div id="wall-comments">' + commentHtml(post) + '</div></div>' +
        '<form id="wall-comment-form" data-id="' + esc(post.id) + '"><div class="reply-target" hidden></div>' +
        '<textarea rows="2" name="content" required maxlength="1000" aria-label="评论内容" placeholder="写下想法或建议…"></textarea>' +
        '<div class="flex"><label class="wall-anon"><input type="checkbox" name="anonymous" checked>匿名评论</label><button class="btn btn-primary btn-sm" type="submit">发表评论</button></div></form>',
        { cls: 'discussion-modal', focusSelector: '[data-action="close-modal"]' });
    }
    function target(form, c) {
      const label = form.querySelector('.reply-target');
      form.dataset.reply = c ? c.id : '';
      label.hidden = !c;
      label.innerHTML = c ? '回复 ' + esc(c.display_name) + ' <button type="button" class="link" data-action="wall-reply" data-id="' + esc(form.dataset.id) + '">取消回复</button>' : '';
      form.elements.content.focus();
    }
    async function click(el) {
      const { id, action, comment } = el.dataset, post = S.find('wall_posts', id);
      if (!post) return;
      if (action === 'wall-edit') return edit(post);
      if (action === 'wall-discuss') {
        if (S.isOnline()) Object.assign(post, (await S.request('/api/wall_posts/' + encodeURIComponent(id))).item);
        if (el.isConnected) thread(post);
        return;
      }
      const form = document.getElementById('wall-comment-form');
      const entry = (post.comments || []).find(c => c.id === comment);
      if (action === 'wall-reply') return target(form, entry);
      if (entry && ownComment(entry) && await confirmDialog({ title: '删除评论？', body: '对这条评论的回复仍会保留。', okText: '删除', danger: true })) {
        if (S.isOnline()) await S.request(route(post) + '/comments/' + encodeURIComponent(comment), { method: 'DELETE' });
        post.comments = post.comments.filter(c => c.id !== comment);
        S.save(); render();
        if (form.isConnected) {
          if (form.dataset.reply === comment) target(form);
          document.getElementById('wall-comments').innerHTML = commentHtml(post);
        }
      }
    }
    async function submit(form) {
      const content = form.elements.content.value.trim(), button = form.querySelector('[type=submit]');
      if (!content || button.disabled) { form.elements.content.focus(); return; }
      const id = form.dataset.id;
      button.disabled = true;
      try {
        if (form.id === 'wall-edit-form') {
          const patch = { content };
          if (!S.isOnline()) patch.edited_at = new Date().toISOString();
          await S.updateAsync('wall_posts', id, patch);
          if (form.isConnected) closeModal();
          render(); toast('纸条已更新', 'success');
          return;
        }
        const post = S.find('wall_posts', id);
        const body = { content, anonymous: form.elements.anonymous.checked, reply_to: form.dataset.reply || null };
        if (S.isOnline()) post.comments = (await S.request(route(post) + '/comment', { method: 'POST', body })).post.comments;
        else {
          const user = S.currentUser();
          post.comments = (post.comments || []).concat({ ...body, id: 'c' + Date.now(), created_at: new Date().toISOString(),
            display_name: body.anonymous ? '匿名成员' : user.name, author_id: user.id });
          S.save();
        }
        render();
        if (!form.isConnected) return;
        form.elements.content.value = '';
        target(form);
        const list = document.getElementById('wall-comments');
        list.innerHTML = commentHtml(post);
        list.lastElementChild.scrollIntoView({ block: 'nearest' });
      } catch (err) { toast(err.message, 'error'); }
      finally { button.disabled = false; }
    }
    return { tools, link, click, submit };
  }
};
