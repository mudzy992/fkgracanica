'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EditorContent, Node, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline as UnderlineIcon,
  Undo2,
  Video,
} from 'lucide-react';
import { Button } from '../../ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { sanitizeNewsHtml } from '../../../lib/news-rich-html';
import { toSafeVideoEmbedUrl } from '../../../lib/video-embed.mjs';
import type { Asset } from './NewsEditorFields';

/**
 * Mobile/Vite-compatible YouTube/Vimeo embed node strictly gated by toSafeVideoEmbedUrl().
 * Renders identical <div data-youtube-video=""><iframe ...></iframe></div> markup as Vite.
 */
const SafeVideoEmbed = Node.create({
  name: 'safeVideoEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element: HTMLElement) => toSafeVideoEmbedUrl(element.getAttribute('src')),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-youtube-video] iframe[src]' }, { tag: 'iframe[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const safeSrc = toSafeVideoEmbedUrl(HTMLAttributes.src);
    if (!safeSrc) return ['p', {}, 'Video zapis nije podržan.'];
    return [
      'div',
      { 'data-youtube-video': '' },
      [
        'iframe',
        {
          src: safeSrc,
          sandbox: 'allow-scripts allow-same-origin allow-presentation',
          referrerpolicy: 'strict-origin-when-cross-origin',
          loading: 'lazy',
          allowfullscreen: '',
        },
      ],
    ];
  },
});

type TiptapNewsEditorProps = {
  value: string;
  onChange: (html: string) => void;
  canBrowseMedia: boolean;
};

export function TiptapNewsEditor({
  value,
  onChange,
  canBrowseMedia,
}: TiptapNewsEditorProps) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaSearch, setMediaSearch] = useState('');
  const [insertError, setInsertError] = useState('');
  const [sourceMode, setSourceMode] = useState(false);

  const assetsQuery = useQuery({
    queryKey: ['news-editor', 'body-assets', mediaSearch],
    enabled: mediaOpen && canBrowseMedia,
    queryFn: async (): Promise<Asset[]> => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (mediaSearch.trim()) query.set('search', mediaSearch.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, {
        headers: getAuthHeader(),
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Medijska biblioteka nije dostupna.');
      const data = await response.json();
      return Array.isArray(data) ? data : (data.data ?? data.items ?? []);
    },
  });

  const editor = useEditor({
    immediatelyRender: false,
    // Strictly restricted to the Vite + Next + Mobile compatible HTML subset (05-API-CONTRACT-INVENTORY §7)
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer' },
      }),
      ImageExtension.configure({
        allowBase64: false,
      }),
      SafeVideoEmbed,
    ],
    content: sanitizeNewsHtml(value) || '<p></p>',
    onUpdate: ({ editor: instance }) => {
      const sanitized = sanitizeNewsHtml(instance.getHTML());
      onChange(sanitized);
    },
    editorProps: {
      transformPastedHTML: (html) => sanitizeNewsHtml(html),
      attributes: {
        'aria-label': 'Sadržaj vijesti',
        class:
          'prose prose-sm max-w-none min-h-[22rem] bg-background p-4 text-text focus:outline-none [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-primary-light [&_a]:underline [&_img]:my-3 [&_img]:max-h-96 [&_img]:rounded-xl [&_iframe]:my-3 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl',
      },
    },
  });

  useEffect(() => {
    if (!editor || sourceMode) return;
    const sanitizedIncoming = sanitizeNewsHtml(value);
    const currentSanitized = sanitizeNewsHtml(editor.getHTML());
    if (sanitizedIncoming !== currentSanitized) {
      editor.commands.setContent(sanitizedIncoming || '<p></p>', { emitUpdate: false });
    }
  }, [editor, sourceMode, value]);

  function handleInsertLink() {
    if (!editor) return;
    setInsertError('');
    const previous = (editor.getAttributes('link').href as string | undefined) ?? 'https://';
    const url = window.prompt('URL linka (http, https ili mailto):', previous);
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
        setInsertError('Dozvoljeni su samo http, https ili mailto linkovi.');
        return;
      }
      editor.chain().focus().extendMarkRange('link').setLink({ href: parsed.toString() }).run();
    } catch {
      setInsertError('Unesite ispravan URL linka.');
    }
  }

  function handleInsertVideo() {
    if (!editor) return;
    setInsertError('');
    const raw = window.prompt('YouTube ili Vimeo URL:', 'https://www.youtube.com/watch?v=');
    if (!raw?.trim()) return;
    const safeEmbed = toSafeVideoEmbedUrl(raw.trim());
    if (!safeEmbed) {
      setInsertError('Podržani su isključivo sigurni HTTPS YouTube i Vimeo linkovi.');
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent({ type: 'safeVideoEmbed', attrs: { src: safeEmbed } })
      .run();
  }

  function handleInsertImage(rawPath: string, alt: string) {
    if (!editor) return;
    setInsertError('');
    const src = rawPath.startsWith('http://') || rawPath.startsWith('https://')
      ? rawPath
      : mediaUrl(rawPath, 'medium');
    if (!src) {
      setInsertError('Neispravna putanja slike.');
      return;
    }
    editor.chain().focus().setImage({ src, alt: alt || '' }).run();
    setMediaOpen(false);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-background">
      <div
        role="toolbar"
        aria-label="Alati za formatiranje vijesti"
        className="flex flex-wrap items-center gap-1 border-b border-[var(--border-subtle)] bg-surface/60 p-2"
      >
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('bold') ? 'default' : 'outline'}
          aria-label="Podebljano"
          aria-pressed={editor?.isActive('bold') ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('italic') ? 'default' : 'outline'}
          aria-label="Kurziv"
          aria-pressed={editor?.isActive('italic') ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('underline') ? 'default' : 'outline'}
          aria-label="Podvučeno"
          aria-pressed={editor?.isActive('underline') ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('heading', { level: 2 }) ? 'default' : 'outline'}
          aria-label="Podnaslov H2"
          aria-pressed={editor?.isActive('heading', { level: 2 }) ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('heading', { level: 3 }) ? 'default' : 'outline'}
          aria-label="Podnaslov H3"
          aria-pressed={editor?.isActive('heading', { level: 3 }) ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('bulletList') ? 'default' : 'outline'}
          aria-label="Lista s tačkama"
          aria-pressed={editor?.isActive('bulletList') ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('orderedList') ? 'default' : 'outline'}
          aria-label="Numerisana lista"
          aria-pressed={editor?.isActive('orderedList') ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('blockquote') ? 'default' : 'outline'}
          aria-label="Citat"
          aria-pressed={editor?.isActive('blockquote') ?? false}
          disabled={sourceMode || !editor}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor?.isActive('link') ? 'default' : 'outline'}
          aria-label="Umetni link"
          disabled={sourceMode || !editor}
          onClick={handleInsertLink}
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label="Umetni sliku"
          disabled={sourceMode || !editor}
          onClick={() => setMediaOpen(true)}
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label="Umetni YouTube ili Vimeo video"
          disabled={sourceMode || !editor}
          onClick={handleInsertVideo}
        >
          <Video className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Poništi"
            disabled={sourceMode || !editor?.can().undo()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Ponovi"
            disabled={sourceMode || !editor?.can().redo()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant={sourceMode ? 'default' : 'ghost'}
            aria-label="HTML izvor"
            aria-pressed={sourceMode}
            onClick={() => {
              if (sourceMode && editor) {
                const cleaned = sanitizeNewsHtml(value);
                onChange(cleaned);
                editor.commands.setContent(cleaned || '<p></p>', { emitUpdate: false });
              }
              setSourceMode((prev) => !prev);
            }}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {insertError ? (
        <p role="alert" className="border-b border-danger/20 bg-danger/10 px-3 py-2 text-xs text-danger">
          {insertError}
        </p>
      ) : null}

      {sourceMode ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => onChange(sanitizeNewsHtml(value))}
          rows={16}
          aria-label="HTML sadržaj vijesti"
          className="w-full resize-y bg-background p-4 font-mono text-xs leading-relaxed text-text outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}

      {mediaOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tiptap-media-picker-title"
            className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="tiptap-media-picker-title" className="font-semibold">
                Umetni sliku u sadržaj
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setMediaOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="space-y-3 overflow-y-auto p-4">
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  aria-label="Pretraži medije"
                  value={mediaSearch}
                  onChange={(event) => setMediaSearch(event.target.value)}
                  placeholder="Pretraži medijsku biblioteku…"
                  className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const url = window.prompt('URL slike (https://…):', 'https://');
                    if (url?.trim()) handleInsertImage(url.trim(), '');
                  }}
                >
                  Unesi URL slike
                </Button>
              </div>
              {!canBrowseMedia ? (
                <p className="text-sm text-text-muted">
                  Medijska biblioteka nije dostupna za vašu ulogu. Možete unijeti URL slike ručno.
                </p>
              ) : assetsQuery.isLoading ? (
                <p className="py-6 text-center text-sm text-text-muted">Učitavanje slika…</p>
              ) : assetsQuery.isError ? (
                <p role="alert" className="text-sm text-danger">
                  {assetsQuery.error instanceof Error
                    ? assetsQuery.error.message
                    : 'Greška pri učitavanju medija.'}
                </p>
              ) : !(assetsQuery.data?.length) ? (
                <p className="py-6 text-center text-sm text-text-muted">
                  Nema pronađenih slika.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {assetsQuery.data.map((asset) => (
                    <button
                      type="button"
                      key={asset.id}
                      onClick={() => handleInsertImage(asset.originalPath, asset.filename)}
                      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left transition hover:border-primary"
                    >
                      <img
                        src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')}
                        alt={asset.filename}
                        className="aspect-square w-full object-cover"
                      />
                      <span className="block truncate p-2 text-xs text-text">{asset.filename}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
