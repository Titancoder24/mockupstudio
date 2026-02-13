
import React, { Suspense } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, Stage, Environment, ContactShadows, Text, Center, PivotControls } from '@react-three/drei'
import { PhoneMockup, LaptopMockup } from './mockups/Models'
import * as THREE from 'three'

interface TextLayer {
    id: string
    text: string
    font: string
    fontSize: number
    color: string
    position: [number, number, number]
}

interface SceneProps {
    deviceType: 'phone' | 'laptop' | 'tablet' | 'watch' | 'custom'
    mockupColor: string
    backgroundColor: string
    isMoving: boolean
    rotation: [number, number, number]
    zoom: number
    animationType: string
    mediaUrl?: string
    mediaType?: 'image' | 'video'
    isClay?: boolean
    logoUrl?: string
    textLayers: TextLayer[]
    activeTextId: string | null
    onUpdateTextLayer: (id: string, updates: Partial<TextLayer>) => void
    deviceId?: string
}

const CameraController: React.FC<{ zoom: number }> = ({ zoom }) => {
    const { camera } = useThree()

    useFrame(() => {
        // Smooth transition for FOV/Zoom using frame-based lerping
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, zoom, 0.1)
        camera.updateProjectionMatrix()
    })

    return null
}

const SceneContent: React.FC<SceneProps & { sceneGroup: React.RefObject<THREE.Group | null> }> = ({
    deviceType,
    mockupColor,
    isMoving,
    rotation,
    animationType,
    mediaUrl,
    mediaType,
    isClay,
    logoUrl,
    textLayers,
    activeTextId,
    onUpdateTextLayer,
    sceneGroup,
    deviceId,
}) => {
    useFrame(() => {
        if (!sceneGroup.current || !isMoving || animationType !== 'spin') return
        sceneGroup.current.rotation.y += 0.015
    })

    return (
        <Suspense fallback={null}>
            <Center>
                <Stage environment="city" intensity={0.6} adjustCamera={false}>
                    <group ref={sceneGroup} rotation={rotation}>
                        {/* Device Mockups */}
                        {deviceType === 'phone' && (
                            <PhoneMockup
                                id={deviceId}
                                color={mockupColor}
                                isMoving={isMoving && animationType !== 'spin'}
                                animationType={animationType}
                                mediaUrl={mediaUrl}
                                mediaType={mediaType}
                                isClay={isClay}
                                logoUrl={logoUrl}
                            />
                        )}
                        {deviceType === 'laptop' && (
                            <LaptopMockup
                                color={mockupColor}
                                isMoving={isMoving && animationType !== 'spin'}
                                animationType={animationType}
                                mediaUrl={mediaUrl}
                                mediaType={mediaType}
                                isClay={isClay}
                                logoUrl={logoUrl}
                            />
                        )}

                        {deviceType !== 'phone' && deviceType !== 'laptop' && deviceType !== 'custom' && (
                            <mesh castShadow receiveShadow>
                                <boxGeometry args={[2, 2, 2]} />
                                <meshStandardMaterial color={mockupColor} metalness={0.5} roughness={0.5} />
                            </mesh>
                        )}


                        {/* Text Layers with Interactive Positioning */}
                        {textLayers.map((layer) => {
                            const isActive = layer.id === activeTextId
                            const content = (
                                <Text
                                    key={layer.id}
                                    position={isActive ? [0, 0, 0] : layer.position}
                                    fontSize={layer.fontSize}
                                    color={layer.color}
                                    font={layer.font}
                                    anchorX="center"
                                    anchorY="middle"
                                    depthOffset={-1}
                                    onPointerDown={(e) => {
                                        e.stopPropagation()
                                        onUpdateTextLayer(layer.id, {})
                                    }}
                                >
                                    {layer.text}
                                </Text>
                            )

                            if (isActive) {
                                return (
                                    <PivotControls
                                        key={layer.id}
                                        depthTest={false}
                                        anchor={[0, 0, 0]}
                                        scale={0.75}
                                        activeAxes={[true, true, true]}
                                        onDrag={(l) => {
                                            const position = new THREE.Vector3()
                                            position.setFromMatrixPosition(l)
                                            onUpdateTextLayer(layer.id, {
                                                position: [position.x, position.y, position.z]
                                            })
                                        }}
                                    >
                                        <group position={layer.position}>
                                            {content}
                                        </group>
                                    </PivotControls>
                                )
                            }

                            return content
                        })}
                    </group>
                </Stage>
            </Center>

            <ContactShadows
                position={[0, -2, 0]}
                opacity={0.5}
                scale={20}
                blur={2.5}
                far={4.5}
            />
            <Environment preset="city" />
        </Suspense>
    )
}

const Scene: React.FC<SceneProps> = (props) => {
    const sceneGroup = React.useRef<THREE.Group>(null)

    return (
        <div style={{ width: '100%', height: '100%', backgroundColor: props.backgroundColor }}>
            <Canvas shadows camera={{ position: [0, 0, 8], fov: 35 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
                <color attach="background" args={[props.backgroundColor]} />
                <ambientLight intensity={0.4} />
                <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />

                <SceneContent {...props} sceneGroup={sceneGroup} />

                <OrbitControls
                    makeDefault
                    minPolarAngle={0}
                    maxPolarAngle={Math.PI / 1.75}
                    enableZoom={true}
                    enablePan={true}
                />
                <CameraController zoom={props.zoom} />
            </Canvas>
        </div>
    )
}

export default React.memo(Scene)

