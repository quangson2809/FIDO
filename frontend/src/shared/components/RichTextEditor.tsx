import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NativeSelect } from '../ui/native-select';
import {
  richTextAlignments,
  richTextBlockTypes,
  richTextFormats,
  safeRichTextUrl,
  sanitizeRichTextHtml,
  toRichTextEditorHtml,
} from '../utils/richTextHtml';
import { richTextExtensions } from './richTextExtensions';
import '../styles/rich-text.css';

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}

const formattingActions = [
  {
    name: 'bold',
    label: 'In đậm',
    text: 'B',
    run: (e: Editor) => e.chain().focus().toggleBold().run(),
  },
  {
    name: 'italic',
    label: 'In nghiêng',
    text: 'I',
    run: (e: Editor) => e.chain().focus().toggleItalic().run(),
  },
  {
    name: 'underline',
    label: 'Gạch chân',
    text: 'U',
    run: (e: Editor) => e.chain().focus().toggleUnderline().run(),
  },
  {
    name: 'strike',
    label: 'Gạch ngang',
    text: 'S',
    run: (e: Editor) => e.chain().focus().toggleStrike().run(),
  },
  {
    name: 'superscript',
    label: 'Chỉ số trên',
    text: 'x²',
    run: (e: Editor) => e.chain().focus().toggleSuperscript().run(),
  },
  {
    name: 'subscript',
    label: 'Chỉ số dưới',
    text: 'x₂',
    run: (e: Editor) => e.chain().focus().toggleSubscript().run(),
  },
  {
    name: 'bulletList',
    label: 'Danh sách dấu đầu dòng',
    text: '• Danh sách',
    run: (e: Editor) => e.chain().focus().toggleBulletList().run(),
  },
  {
    name: 'orderedList',
    label: 'Danh sách đánh số',
    text: '1. Danh sách',
    run: (e: Editor) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    name: 'blockquote',
    label: 'Trích dẫn',
    text: '“ Trích dẫn',
    run: (e: Editor) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    name: 'code',
    label: 'Mã nội tuyến',
    text: 'Mã',
    run: (e: Editor) => e.chain().focus().toggleCode().run(),
  },
  {
    name: 'codeBlock',
    label: 'Khối mã',
    text: 'Khối mã',
    run: (e: Editor) => e.chain().focus().toggleCodeBlock().run(),
  },
];

const formatLabels = {
  color: 'Màu chữ',
  highlight: 'Màu nền',
  font: 'Phông chữ',
} as const;

const headingLevels = [2, 3, 4, 5] as const;
const preserveSelection = (event: React.MouseEvent) => event.preventDefault();

export default function RichTextEditor({
  value,
  onChange,
  label,
  disabled = false,
}: RichTextEditorProps) {
  const labelId = useId();
  const [initialContent] = useState(() =>
    typeof document === 'undefined' ? '' : toRichTextEditorHtml(value),
  );
  const lastValue = useRef(value);
  const source = useRef({ value, normalized: '' });
  const [linkInput, setLinkInput] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);
  const editor = useEditor({
    extensions: richTextExtensions,
    content: initialContent,
    editable: !disabled,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-labelledby': labelId,
        'aria-readonly': String(disabled),
        class: 'rich-text-content min-h-28 px-3 py-2 outline-none',
      },
      transformPastedHTML: sanitizeRichTextHtml,
    },
    onCreate: ({ editor }) => {
      source.current.normalized = editor.getHTML();
    },
    onUpdate: ({ editor }) => {
      const normalized = editor.getHTML();
      const html =
        normalized === source.current.normalized
          ? source.current.value
          : editor.isEmpty
            ? ''
            : normalized;
      lastValue.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor || value === lastValue.current) return;
    const content = toRichTextEditorHtml(value);
    if (content !== editor.getHTML()) {
      editor
        .chain()
        .setMeta('addToHistory', false)
        .setContent(content, { emitUpdate: false })
        .run();
    }
    source.current = { value, normalized: editor.getHTML() };
    lastValue.current = value;
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  const activeHeading = headingLevels.find((level) => editor?.isActive('heading', { level }));
  const activeBlock = richTextBlockTypes.find((type) => editor?.isActive(type));
  const blockAttributes = activeBlock ? editor?.getAttributes(activeBlock) : undefined;
  const inList = Boolean(editor?.isActive('listItem'));
  const indent = Number(blockAttributes?.indent ?? 0);
  const canIndent =
    editor && (inList ? editor.can().sinkListItem('listItem') : activeBlock && indent < 4);
  const canOutdent =
    editor && (inList ? editor.can().liftListItem('listItem') : activeBlock && indent > 0);

  function changeIndent(direction: -1 | 1) {
    if (!editor) return;
    if (inList) {
      const command = editor.chain().focus();
      if (direction === 1) command.sinkListItem('listItem').run();
      else command.liftListItem('listItem').run();
    } else if (activeBlock) {
      const next = indent + direction;
      editor
        .chain()
        .focus()
        .updateAttributes(activeBlock, { indent: next ? String(next) : null })
        .run();
    }
  }

  function closeLink() {
    setLinkInput(null);
    setLinkError(false);
    editor?.commands.focus();
  }

  function saveLink() {
    if (!editor || linkInput === null) return;
    const href = safeRichTextUrl(linkInput);
    if (!href) {
      setLinkError(true);
      return;
    }

    const command = editor.chain().focus().extendMarkRange('link');
    if (editor.state.selection.empty && !editor.isActive('link')) {
      command.insertContent({
        type: 'text',
        text: href,
        marks: [{ type: 'link', attrs: { href } }],
      });
    } else {
      command.setLink({ href });
    }
    command.run();
    closeLink();
  }

  return (
    <div className="min-w-0 space-y-1">
      <span id={labelId} className="block text-xs font-semibold">
        {label}
      </span>
      <div className="rounded-lg border border-border-subtle bg-white focus-within:ring-2 focus-within:ring-ring">
        <fieldset
          aria-label="Định dạng văn bản"
          disabled={disabled || !editor}
          className="flex min-w-0 flex-wrap items-center gap-1 border-0 border-b border-border-subtle bg-surface-container-low p-2"
        >
          <NativeSelect
            aria-label="Kiểu đoạn"
            variant="compact"
            value={activeHeading ? String(activeHeading) : 'paragraph'}
            onChange={(event) => {
              if (!editor) return;
              const level = headingLevels.find((item) => String(item) === event.target.value);
              if (level) editor.chain().focus().setHeading({ level }).run();
              else editor.chain().focus().setParagraph().run();
            }}
          >
            <option value="paragraph">Đoạn văn</option>
            {headingLevels.map((level) => (
              <option key={level} value={level}>
                Tiêu đề {level}
              </option>
            ))}
          </NativeSelect>
          {formattingActions.map(({ name, label: actionLabel, text, run }) => (
            <Button
              key={name}
              type="button"
              variant={editor?.isActive(name) ? 'default' : 'outline'}
              size="sm"
              aria-label={actionLabel}
              title={actionLabel}
              aria-pressed={Boolean(editor?.isActive(name))}
              onMouseDown={preserveSelection}
              onClick={() => editor && run(editor)}
            >
              {text}
            </Button>
          ))}
          <NativeSelect
            aria-label="Căn lề"
            variant="compact"
            disabled={!activeBlock}
            value={blockAttributes?.alignment ?? 'left'}
            onChange={(event) => {
              if (activeBlock)
                editor
                  ?.chain()
                  .focus()
                  .updateAttributes(activeBlock, {
                    alignment: event.target.value,
                  })
                  .run();
            }}
          >
            {Object.entries(richTextAlignments).map(([key, text]) => (
              <option key={key} value={key}>
                Căn {text.toLowerCase()}
              </option>
            ))}
          </NativeSelect>
          {Object.entries(richTextFormats).map(([format, choices]) => (
            <NativeSelect
              key={format}
              aria-label={formatLabels[format as keyof typeof formatLabels]}
              variant="compact"
              value={editor?.getAttributes(format).value ?? ''}
              onChange={(event) => {
                if (!editor) return;
                const command = editor.chain().focus();
                if (event.target.value)
                  command.setMark(format, { value: event.target.value }).run();
                else command.unsetMark(format).run();
              }}
            >
              <option value="">{formatLabels[format as keyof typeof formatLabels]}</option>
              {Object.entries(choices).map(([key, text]) => (
                <option key={key} value={key}>
                  {text}
                </option>
              ))}
            </NativeSelect>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canIndent}
            onMouseDown={preserveSelection}
            onClick={() => changeIndent(1)}
          >
            Tăng lề
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canOutdent}
            onMouseDown={preserveSelection}
            onClick={() => changeIndent(-1)}
          >
            Giảm lề
          </Button>
          <Button
            type="button"
            variant={editor?.isActive('link') ? 'default' : 'outline'}
            size="sm"
            aria-pressed={Boolean(editor?.isActive('link'))}
            aria-expanded={linkInput !== null}
            onMouseDown={preserveSelection}
            onClick={() => {
              setLinkError(false);
              setLinkInput(editor?.getAttributes('link').href ?? '');
            }}
          >
            Liên kết
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!editor?.can().undo()}
            onMouseDown={preserveSelection}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            Hoàn tác
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!editor?.can().redo()}
            onMouseDown={preserveSelection}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            Làm lại
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onMouseDown={preserveSelection}
            onClick={() =>
              editor
                ?.chain()
                .focus()
                .unsetAllMarks()
                .clearNodes()
                .resetAttributes('paragraph', ['alignment', 'indent'])
                .run()
            }
          >
            Xóa định dạng
          </Button>
        </fieldset>
        {linkInput !== null && (
          <fieldset
            disabled={disabled}
            className="min-w-0 space-y-1 border-0 border-b border-border-subtle p-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Địa chỉ liên kết"
                aria-invalid={linkError}
                autoFocus
                type="text"
                inputMode="url"
                variant="compact"
                className="min-w-0 flex-1"
                value={linkInput}
                onChange={(event) => {
                  setLinkInput(event.target.value);
                  setLinkError(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    saveLink();
                  }
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    closeLink();
                  }
                }}
              />
              <Button type="button" variant="default" size="sm" onClick={saveLink}>
                Áp dụng liên kết
              </Button>
              {editor?.isActive('link') && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    editor.chain().focus().extendMarkRange('link').unsetLink().run();
                    closeLink();
                  }}
                >
                  Xóa liên kết
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={closeLink}>
                Hủy
              </Button>
            </div>
            {linkError && (
              <p role="alert" className="text-sm text-destructive">
                Nhập địa chỉ HTTPS hoặc đường dẫn nội bộ.
              </p>
            )}
          </fieldset>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
