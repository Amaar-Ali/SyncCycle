import React from 'react';
import { getMoodInfo } from '@/utils/moodUtils';
import { Badge } from '@/components/ui/badge';

interface MoodDisplayProps {
  mood: string;
  variant?: 'default' | 'badge' | 'emoji-only' | 'label-only';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const MoodDisplay: React.FC<MoodDisplayProps> = ({ 
  mood, 
  variant = 'default', 
  size = 'md',
  className = ''
}) => {
  const moodInfo = getMoodInfo(mood);

  if (!moodInfo) {
    return variant === 'emoji-only' ? (
      <span className={className}>😶</span>
    ) : variant === 'label-only' ? (
      <span className={className}>Unknown</span>
    ) : (
      <span className={`text-muted-foreground ${className}`}>😶 Unknown</span>
    );
  }

  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  };

  const emojiSizeClasses = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-xl'
  };

  switch (variant) {
    case 'emoji-only':
      return (
        <span className={`${emojiSizeClasses[size]} ${className}`}>
          {moodInfo.emoji}
        </span>
      );

    case 'label-only':
      return (
        <span className={`${sizeClasses[size]} ${className}`}>
          {moodInfo.label}
        </span>
      );

    case 'badge':
      return (
        <Badge 
          variant="secondary" 
          className={`flex items-center gap-1 ${className}`}
          style={{ backgroundColor: `${moodInfo.color}20`, color: moodInfo.color, borderColor: `${moodInfo.color}40` }}
        >
          <span>{moodInfo.emoji}</span>
          <span className="capitalize">{moodInfo.label}</span>
        </Badge>
      );

    case 'default':
    default:
      return (
        <span className={`flex items-center gap-1 ${sizeClasses[size]} ${className}`}>
          <span className={emojiSizeClasses[size]}>{moodInfo.emoji}</span>
          <span className="capitalize">{moodInfo.label}</span>
        </span>
      );
  }
};

export default MoodDisplay;