import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Button, Modal, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

type CropRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type CropRequest = {
  id: number;
  file: File;
  src: string;
  aspect?: number | null;
  title?: string;
  description?: string;
  resolve: (file: File | null) => void;
};

export type ImageCropOptions = {
  aspect?: number | null;
  title?: string;
  description?: string;
};

const MIN_CROP_SIZE = 56;
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/bmp']);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const isSupportedPhoto = (file: File) => SUPPORTED_IMAGE_TYPES.has(file.type);

const getOutputType = (file: File) => {
  if (file.type === 'image/png' || file.type === 'image/webp') return file.type;
  return 'image/jpeg';
};

const getOutputName = (name: string, type: string) => {
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  return name.replace(/\.[^.]+$/, '') + '-crop.' + ext;
};

const aspectLabel = (aspect: number | null | undefined, t: any) => {
  if (!aspect) return t('file:freeCrop');
  const presets: Array<[number, string]> = [
    [1, '1:1'],
    [3 / 2, '3:2'],
    [5 / 2, '5:2'],
    [16 / 9, '16:9'],
    [9 / 16, '9:16'],
    [4 / 5, '4:5'],
    [3 / 4, '3:4'],
  ];
  const match = presets.find(([value]) => Math.abs(value - aspect) < 0.02);
  return match ? t('file:fixedRatio', { ratio: match[1] }) : t('file:fixedRatio', { ratio: `${aspect.toFixed(2)}:1` });
};

const makeInitialCrop = (width: number, height: number, aspect?: number | null): CropRect => {
  if (!width || !height) return { x: 0, y: 0, width: 0, height: 0 };

  if (aspect && aspect > 0) {
    let cropWidth = width * 0.86;
    let cropHeight = cropWidth / aspect;
    if (cropHeight > height * 0.86) {
      cropHeight = height * 0.86;
      cropWidth = cropHeight * aspect;
    }
    cropWidth = Math.max(Math.min(cropWidth, width), Math.min(MIN_CROP_SIZE, width));
    cropHeight = Math.max(Math.min(cropHeight, height), Math.min(MIN_CROP_SIZE, height));
    return {
      x: (width - cropWidth) / 2,
      y: (height - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    };
  }

  const cropWidth = width * 0.86;
  const cropHeight = height * 0.86;
  return {
    x: (width - cropWidth) / 2,
    y: (height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
  };
};

function ImageCropperModal({
  request,
  onDone,
}: {
  request: CropRequest;
  onDone: (file: File | null) => void;
}) {
  const { t } = useTranslation(['file', 'common']);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 0, height: 0 });
  const [confirming, setConfirming] = useState(false);
  const dragRef = useRef<{
    mode: 'move' | 'resize';
    handle?: string;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);

  const cropModeLabel = useMemo(() => aspectLabel(request.aspect, t), [request.aspect, t]);

  const syncStage = useCallback(() => {
    const image = imageRef.current;
    if (!image) return;
    const rect = image.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    setStageSize({ width: rect.width, height: rect.height });
    setCrop(makeInitialCrop(rect.width, rect.height, request.aspect));
  }, [request.aspect]);

  useEffect(() => {
    setStageSize({ width: 0, height: 0 });
    setNaturalSize({ width: 0, height: 0 });
    setCrop({ x: 0, y: 0, width: 0, height: 0 });
    setConfirming(false);
    dragRef.current = null;
  }, [request.id]);

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;

    const observer = new ResizeObserver(() => syncStage());
    observer.observe(image);
    window.addEventListener('resize', syncStage);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncStage);
    };
  }, [syncStage]);

  const handleImageLoad = () => {
    const image = imageRef.current;
    if (!image) return;
    setNaturalSize({ width: image.naturalWidth, height: image.naturalHeight });
    requestAnimationFrame(syncStage);
  };

  const resetCrop = () => {
    setCrop(makeInitialCrop(stageSize.width, stageSize.height, request.aspect));
  };

  const applyMove = (dx: number, dy: number, start: CropRect) => {
    setCrop({
      ...start,
      x: clamp(start.x + dx, 0, stageSize.width - start.width),
      y: clamp(start.y + dy, 0, stageSize.height - start.height),
    });
  };

  const applyFreeResize = (dx: number, dy: number, start: CropRect, handle: string) => {
    let left = start.x;
    let right = start.x + start.width;
    let top = start.y;
    let bottom = start.y + start.height;

    if (handle.includes('w')) left = clamp(start.x + dx, 0, right - MIN_CROP_SIZE);
    if (handle.includes('e')) right = clamp(start.x + start.width + dx, left + MIN_CROP_SIZE, stageSize.width);
    if (handle.includes('n')) top = clamp(start.y + dy, 0, bottom - MIN_CROP_SIZE);
    if (handle.includes('s')) bottom = clamp(start.y + start.height + dy, top + MIN_CROP_SIZE, stageSize.height);

    setCrop({ x: left, y: top, width: right - left, height: bottom - top });
  };

  const applyFixedResize = (dx: number, dy: number, start: CropRect, handle: string, aspect: number) => {
    const east = handle.includes('e');
    const south = handle.includes('s');
    const anchorX = east ? start.x : start.x + start.width;
    const anchorY = south ? start.y : start.y + start.height;
    const desiredByX = start.width + (east ? dx : -dx);
    const desiredByY = (start.height + (south ? dy : -dy)) * aspect;
    let nextWidth = Math.max(desiredByX, desiredByY, MIN_CROP_SIZE);
    const maxWidth = Math.max(
      MIN_CROP_SIZE,
      Math.min(
        east ? stageSize.width - anchorX : anchorX,
        (south ? stageSize.height - anchorY : anchorY) * aspect,
      ),
    );
    nextWidth = clamp(nextWidth, MIN_CROP_SIZE, maxWidth);
    const nextHeight = nextWidth / aspect;
    setCrop({
      x: east ? anchorX : anchorX - nextWidth,
      y: south ? anchorY : anchorY - nextHeight,
      width: nextWidth,
      height: nextHeight,
    });
  };

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLElement>,
    mode: 'move' | 'resize',
    handle?: string,
  ) => {
    if (event.button !== 0) return;
    dragRef.current = {
      mode,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startCrop: crop,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (drag.mode === 'move') {
      applyMove(dx, dy, drag.startCrop);
    } else if (drag.handle) {
      if (request.aspect && request.aspect > 0) {
        applyFixedResize(dx, dy, drag.startCrop, drag.handle, request.aspect);
      } else {
        applyFreeResize(dx, dy, drag.startCrop, drag.handle);
      }
    }
    event.preventDefault();
  };

  const stopDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // 短いドラッグ後は pointer capture が解放済みの場合がある。
    }
  };

  const confirmCrop = async () => {
    const image = imageRef.current;
    if (!image || !crop.width || !crop.height || !stageSize.width || !stageSize.height) {
      onDone(null);
      return;
    }

    setConfirming(true);
    try {
      const scaleX = naturalSize.width / stageSize.width;
      const scaleY = naturalSize.height / stageSize.height;
      const sourceX = Math.round(crop.x * scaleX);
      const sourceY = Math.round(crop.y * scaleY);
      const sourceWidth = Math.round(crop.width * scaleX);
      const sourceHeight = Math.round(crop.height * scaleY);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, sourceWidth);
      canvas.height = Math.max(1, sourceHeight);
      const context = canvas.getContext('2d');
      if (!context) {
        onDone(null);
        return;
      }
      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      const outputType = getOutputType(request.file);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputType, 0.92));
      if (!blob) {
        onDone(null);
        return;
      }
      onDone(new File([blob], getOutputName(request.file.name, outputType), {
        type: outputType,
        lastModified: Date.now(),
      }));
    } finally {
      setConfirming(false);
    }
  };

  const handles = ['nw', 'ne', 'sw', 'se'];

  return (
    <Modal
      title={request.title || t('file:cropImage')}
      open
      centered
      width={920}
      okText={t('file:confirmUse')}
      cancelText={t('common:cancel')}
      onOk={confirmCrop}
      onCancel={() => onDone(null)}
      confirmLoading={confirming}
      destroyOnHidden
      className="image-cropper-modal"
      zIndex={1400}
    >
      <div className="image-cropper">
        <div className="image-cropper-toolbar">
          <span>{request.description || t('file:cropDefaultDesc')}</span>
          <Space size={8}>
            <strong>{cropModeLabel}</strong>
            <Button size="small" icon={<ReloadOutlined />} onClick={resetCrop}>{t('file:recenter')}</Button>
          </Space>
        </div>

        <div className="image-cropper-stage">
          <div
            ref={stageRef}
            className="image-cropper-stage-inner"
            style={{ width: stageSize.width || undefined, height: stageSize.height || undefined }}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDrag}
            onPointerCancel={stopDrag}
          >
            <img ref={imageRef} src={request.src} alt="" onLoad={handleImageLoad} draggable={false} />
            {stageSize.width > 0 && stageSize.height > 0 && (
              <>
                <div className="image-cropper-dim image-cropper-dim-top" style={{ height: crop.y }} />
                <div
                  className="image-cropper-dim image-cropper-dim-left"
                  style={{ top: crop.y, width: crop.x, height: crop.height }}
                />
                <div
                  className="image-cropper-dim image-cropper-dim-right"
                  style={{ top: crop.y, left: crop.x + crop.width, height: crop.height }}
                />
                <div className="image-cropper-dim image-cropper-dim-bottom" style={{ top: crop.y + crop.height }} />
                <div
                  className="image-cropper-box"
                  style={{
                    transform: `translate(${crop.x}px, ${crop.y}px)`,
                    width: crop.width,
                    height: crop.height,
                  }}
                  onPointerDown={(event) => handlePointerDown(event, 'move')}
                >
                  <span className="image-cropper-grid" />
                  {handles.map((handle) => (
                    <span
                      key={handle}
                      className={`image-cropper-handle image-cropper-handle-${handle}`}
                      onPointerDown={(event) => handlePointerDown(event, 'resize', handle)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function useImageCropper(): {
  cropImage: (file: File, options?: ImageCropOptions) => Promise<File | null>;
  cropperNode: ReactNode;
} {
  const [request, setRequest] = useState<CropRequest | null>(null);

  const closeRequest = useCallback((file: File | null) => {
    setRequest((current) => {
      if (!current) return null;
      URL.revokeObjectURL(current.src);
      current.resolve(file);
      return null;
    });
  }, []);

  const cropImage = useCallback((file: File, options?: ImageCropOptions) => {
    if (!file.type.startsWith('image/') || !isSupportedPhoto(file)) {
      return Promise.resolve(file);
    }

    return new Promise<File | null>((resolve) => {
      const src = URL.createObjectURL(file);
      setRequest({
        id: Date.now(),
        file,
        src,
        aspect: options?.aspect ?? null,
        title: options?.title,
        description: options?.description,
        resolve,
      });
    });
  }, []);

  const cropperNode = request ? <ImageCropperModal request={request} onDone={closeRequest} /> : null;

  return { cropImage, cropperNode };
}
