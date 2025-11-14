'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EmojiPicker } from '@/components/EmojiPicker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MultiSelect } from '@/components/ui/multi-select';
import { useRequest } from 'ahooks';
import { cn } from '@/lib/utils';
import { useAlert } from '@/components/AlertProvider';
import api from '@/lib/api-client';

interface CreatePromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  availableGroups: string[];
}

export function CreatePromptDialog({
  open,
  onOpenChange,
  onSuccess,
  availableGroups
}: CreatePromptDialogProps) {
  const { showAlert } = useAlert();
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [emoji, setEmoji] = useState('');
  const [description, setDescription] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const { loading, run: createPrompt } = useRequest(
    async () => {
      return await api.post('/prompts', {
        name,
        prompt,
        emoji,
        description,
        groups: selectedGroups
      });
    },
    {
      manual: true,
      onSuccess: () => {
        onSuccess?.();
        handleClose();
      },
      onError: (error) => {
        showAlert({ description: error.message });
      }
    }
  );

  const handleClose = () => {
    setName('');
    setPrompt('');
    setEmoji('');
    setDescription('');
    setSelectedGroups([]);
    onOpenChange(false);
  };

  const handleSubmit = () => {
    if (!name.trim() || !prompt.trim()) {
      showAlert({ description: '名称和提示词内容不能为空' });
      return;
    }
    createPrompt();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto w-[95vw] md:w-full">
        <DialogClose onClick={handleClose} />
        <DialogHeader>
          <DialogTitle>创建提示词</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 md:space-y-4 mt-3 md:mt-4">
          {/* Emoji 选择器 */}
          <div>
            <label className="block text-xs md:text-sm font-medium mb-1 md:mb-2">Emoji</label>
            <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
              <PopoverTrigger>
                <Button
                  type="button"
                  variant="outline"
                  className={cn('w-12 h-12', emoji ? 'text-2xl' : 'text-sm')}
                >
                  {emoji || '选择'}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start">
                <EmojiPicker
                  onEmojiClick={(selectedEmoji) => {
                    setEmoji(selectedEmoji);
                    setShowEmojiPicker(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* 名称 */}
          <div>
            <label className="block text-xs md:text-sm font-medium mb-1 md:mb-2">
              名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入名称"
              className="text-sm md:text-base"
            />
          </div>

          {/* 描述 */}
          <div>
            <label className="block text-xs md:text-sm font-medium mb-1 md:mb-2">描述</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="输入描述"
              className="text-sm md:text-base"
            />
          </div>

          {/* 分组 */}
          <div>
            <label className="block text-xs md:text-sm font-medium mb-1 md:mb-2">分组</label>
            <MultiSelect
              options={availableGroups}
              selected={selectedGroups}
              onChange={setSelectedGroups}
              placeholder="选择或创建分组"
              allowCustom={true}
            />
          </div>

          {/* 提示词内容 */}
          <div>
            <label className="block text-xs md:text-sm font-medium mb-1 md:mb-2">
              提示词 <span className="text-red-500">*</span>
            </label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="输入提示词内容"
              rows={8}
              className="font-mono text-xs md:text-sm"
            />
            <div className="text-xs text-slate-500 mt-1">字符数: {prompt.length}</div>
          </div>
        </div>

        <DialogFooter className="mt-4 md:mt-6 flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="w-full sm:w-auto">
            {loading ? '创建中...' : '创建'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
