
import React, { useRef, useMemo, Suspense, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useTexture, useVideoTexture } from '@react-three/drei'
import * as THREE from 'three'

interface MockupProps {
    id?: string
    color?: string
    mediaUrl?: string
    mediaType?: 'image' | 'video'
    isMoving?: boolean
    animationType?: string
    isClay?: boolean
    logoUrl?: string
}

const roundedRect = (w: number, h: number, r: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return s;
}

const FitToScreen = (tex: THREE.Texture, screenAspect: number) => {
    const image = tex.image as any;
    if (!image) return;

    const imgWidth = image.videoWidth || image.width;
    const imgHeight = image.videoHeight || image.height;

    if (!imgWidth || !imgHeight) return;

    const imageAspect = imgWidth / imgHeight;

    // Reset defaults
    tex.matrixAutoUpdate = false;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 16;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    // "Cover" Algorithm
    // If Image is wider than Screen (ImageAspect > ScreenAspect) -> Crop Width
    // If Image is taller than Screen (ImageAspect < ScreenAspect) -> Crop Height

    if (imageAspect > screenAspect) {
        // Image is Wider: Match Height, Crop Horizontal
        // visibleWidth = screenAspect / imageAspect
        const visibleWidth = screenAspect / imageAspect;
        tex.repeat.set(visibleWidth, 1);
        tex.offset.set((1 - visibleWidth) / 2, 0);
    } else {
        // Image is Taller: Match Width, Crop Vertical
        // visibleHeight = imageAspect / screenAspect
        const visibleHeight = imageAspect / screenAspect;
        tex.repeat.set(1, visibleHeight);
        tex.offset.set(0, (1 - visibleHeight) / 2);
    }

    tex.needsUpdate = true;
}

const ImageScreen: React.FC<{ url: string; aspectRatio: number }> = ({ url, aspectRatio }) => {
    const tex = useTexture(url);

    useEffect(() => {
        if (tex) {
            tex.colorSpace = THREE.SRGBColorSpace;
            FitToScreen(tex, aspectRatio);
        }
    }, [tex, aspectRatio, url]);

    return (
        <meshPhysicalMaterial
            map={tex}
            emissiveMap={tex}
            emissive="#ffffff"
            emissiveIntensity={0.6} // "OLED" brightness
            roughness={0.2}
            metalness={0.0} // Glass is dielectric
            clearcoat={1.0} // Physical glass layer
            clearcoatRoughness={0.1}
            envMapIntensity={0.3} // Prevent reflections from washing out image
            toneMapped={false}
        />
    );
};

const VideoScreen: React.FC<{ url: string; aspectRatio: number }> = ({ url, aspectRatio }) => {
    const tex = useVideoTexture(url, {
        unsuspend: 'canplay',
        muted: true,
        loop: true,
        start: true,
        playsInline: true,
    });

    useEffect(() => {
        if (tex) {
            tex.colorSpace = THREE.SRGBColorSpace;
            const video = tex.image as HTMLVideoElement;
            const onLoaded = () => FitToScreen(tex, aspectRatio);

            if (video.readyState >= 2) onLoaded();
            else video.addEventListener('loadeddata', onLoaded);

            return () => video.removeEventListener('loadeddata', onLoaded);
        }
    }, [tex, aspectRatio, url]);

    return (
        <meshPhysicalMaterial
            map={tex}
            emissiveMap={tex}
            emissive="#ffffff"
            emissiveIntensity={0.6}
            roughness={0.2}
            metalness={0.0}
            clearcoat={1.0}
            clearcoatRoughness={0.1}
            envMapIntensity={0.3}
            toneMapped={false}
        />
    );
};

const ScreenMaterial: React.FC<{
    url: string;
    type: 'image' | 'video';
    aspectRatio: number;
}> = ({ url, type, aspectRatio }) => {
    return type === 'video' ?
        <VideoScreen key={url} url={url} aspectRatio={aspectRatio} /> :
        <ImageScreen key={url} url={url} aspectRatio={aspectRatio} />;
};

const LogoPlane = ({ url, position, rotation, size }: { url: string; position: any; rotation: any; size: any }) => {
    const tex = useTexture(url);
    return (
        <mesh position={position} rotation={rotation}>
            <planeGeometry args={size} />
            <meshStandardMaterial map={tex} transparent alphaTest={0.5} />
        </mesh>
    );
};

const PhoneContent: React.FC<MockupProps> = ({ id = 'iphone-15-pro', color = '#1a1a1a', mediaUrl, mediaType = 'image', isMoving, animationType, isClay, logoUrl }) => {
    const group = useRef<THREE.Group>(null);
    const config = useMemo(() => {
        const lid = id.toLowerCase();
        const island = lid.includes('14-pro') || ['15', '16', '17'].some(v => lid.includes(v));
        const flat = !lid.includes('iphone-x') && !lid.includes('11');
        const plus = ['max', 'plus', 'ultra'].some(v => lid.includes(v));
        const mini = lid.includes('mini');
        const size: [number, number, number] = plus ? [2.5, 5.2, 0.16] : mini ? [1.9, 4.2, 0.14] : [2.1, 4.6, 0.16];
        return { island, size, aspect: size[0] / size[1], radius: lid.includes('iphone-x') || lid.includes('11') ? 0.55 : 0.52, flat };
    }, [id]);

    // const logoTexture = logoUrl ? useTexture(logoUrl) : null;
    useFrame(state => {
        if (!group.current || !isMoving) return;
        const t = state.clock.elapsedTime * 0.4;
        const g = group.current;
        if (animationType === 'float') { g.position.y = Math.sin(t * 2) * 0.15; g.rotation.z = Math.sin(t) * 0.05; }
        else if (animationType === 'spin') g.rotation.y += 0.01;
        else if (animationType === 'tilt') { g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, Math.sin(t * 2) * 0.2, 0.05); g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, Math.cos(t * 3) * 0.2, 0.05); }
    });

    const [w, h, d] = config.size;
    const b = 0.025;

    // Memoize the geometry args to prevent recreation on every render
    const screenGeometryArgs = useMemo(() => {
        return [roundedRect(w - b * 2, h - b * 2, config.radius - b)] as const;
    }, [w, h, b, config.radius]);

    // UV Normalization for ShapeGeometry
    const screenMesh = useRef<THREE.Mesh>(null);
    React.useLayoutEffect(() => {
        if (screenMesh.current && screenMesh.current.geometry) {
            const geo = screenMesh.current.geometry;
            const pos = geo.attributes.position;
            const uv = geo.attributes.uv;

            // Shape geometry is centered, so we can map based on width/height
            // range is [-width/2, width/2] -> [0, 1]
            const screenW = w - b * 2;
            const screenH = h - b * 2;

            for (let i = 0; i < pos.count; i++) {
                const x = pos.getX(i);
                const y = pos.getY(i);
                // Simple linear mapping: (value - min) / (max - min)
                // Min is -screenW/2, Max is screenW/2. Length is screenW.
                const u = (x + screenW / 2) / screenW;
                const v = (y + screenH / 2) / screenH;
                uv.setXY(i, u, v);
            }
            uv.needsUpdate = true;
        }
    }, [screenGeometryArgs]); // Re-run only if geometry changes

    return (
        <group ref={group}>
            <RoundedBox args={config.size} radius={config.radius} smoothness={16}>
                <meshStandardMaterial color={isClay ? '#fff' : color} metalness={isClay ? 0 : 0.9} roughness={isClay ? 0.8 : 0.1} />
            </RoundedBox>
            <mesh ref={screenMesh} position={[0, 0, d / 2 + 0.005]}>
                <shapeGeometry args={screenGeometryArgs} />
                {mediaUrl ? <ScreenMaterial url={mediaUrl} type={mediaType} aspectRatio={config.aspect} /> : <meshStandardMaterial color="#000" />}
            </mesh>
            {config.island ? (
                <mesh position={[0, h * 0.38, d / 2 + 0.012]} rotation={[0, 0, Math.PI / 2]}>
                    <capsuleGeometry args={[0.07, 0.25, 12, 24]} />
                    <meshStandardMaterial color="#000" />
                </mesh>
            ) : (
                <mesh position={[0, h * 0.445, d / 2 + 0.012]}>
                    <shapeGeometry args={[roundedRect(w * 0.4, 0.1, 0.04)]} />
                    <meshStandardMaterial color="#000" />
                </mesh>
            )}
            {logoUrl && <LogoPlane url={logoUrl} position={[0, 0, -d / 2 - 0.005]} rotation={[0, Math.PI, 0]} size={[0.5, 0.5]} />}
        </group>
    );
};

export const PhoneMockup: React.FC<MockupProps> = (props) => (
    <Suspense fallback={null}>
        <PhoneContent {...props} />
    </Suspense>
)

const LaptopContent: React.FC<MockupProps> = ({ color = '#2e2e2e', mediaUrl, mediaType = 'image', isMoving, animationType, isClay, logoUrl }) => {
    const group = useRef<THREE.Group>(null);
    // const logoTexture = logoUrl ? useTexture(logoUrl) : null;
    useFrame(state => {
        if (!group.current || !isMoving) return;
        const t = state.clock.elapsedTime * 0.3;
        const g = group.current;
        if (animationType === 'float') g.position.y = -0.5 + Math.sin(t * 2.5) * 0.12;
        else if (animationType === 'spin') g.rotation.y += 0.005;
        else if (animationType === 'tilt') { g.rotation.z = Math.sin(t) * 0.04; g.rotation.x = Math.cos(t) * 0.03; }
    });

    return (
        <group ref={group} position={[0, -0.5, 0]}>
            <RoundedBox args={[5, 0.15, 3.5]} radius={0.05} position={[0, 0, 0]}>
                <meshStandardMaterial color={isClay ? '#fff' : color} metalness={isClay ? 0 : 0.9} roughness={isClay ? 0.8 : 0.05} />
            </RoundedBox>
            {logoUrl && <LogoPlane url={logoUrl} position={[0, 0.1, 1.2]} rotation={[-Math.PI / 2, 0, 0]} size={[0.8, 0.8]} />}
            <group position={[0, 0.075, -1.7]} rotation={[-0.15, 0, 0]}>
                <RoundedBox args={[5, 3.2, 0.1]} radius={0.05} position={[0, 1.6, 0]}>
                    <meshStandardMaterial color={isClay ? '#fff' : color} metalness={isClay ? 0 : 0.9} roughness={0.1} />
                </RoundedBox>
                {mediaUrl ? (
                    <mesh position={[0, 1.6, 0.051]}>
                        <planeGeometry args={[4.8, 3]} />
                        <ScreenMaterial url={mediaUrl} type={mediaType} aspectRatio={4.8 / 3} />
                    </mesh>
                ) : <mesh position={[0, 1.6, 0.049]}><planeGeometry args={[4.8, 3]} /><meshStandardMaterial emissive="#fff" emissiveIntensity={0.5} /></mesh>}
            </group>
        </group>
    );
};

export const LaptopMockup: React.FC<MockupProps> = (props) => (
    <Suspense fallback={null}>
        <LaptopContent {...props} />
    </Suspense>
)
