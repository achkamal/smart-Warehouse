import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { topic, payload } = body;

    if (!topic || payload === undefined) {
      return NextResponse.json(
        { error: 'Topic dan payload harus diisi.' },
        { status: 400 }
      );
    }

    const mqttClient = (global as any).mqttClient;

    if (!mqttClient || !mqttClient.connected) {
      return NextResponse.json(
        { error: 'MQTT broker tidak terhubung. Perintah tidak dapat dikirim.' },
        { status: 503 }
      );
    }

    const payloadStr = typeof payload === 'string' ? payload : JSON.stringify(payload);

    // Publish to MQTT broker
    mqttClient.publish(topic, payloadStr, { qos: 1 }, (err: any) => {
      if (err) {
        console.error('MQTT publish error:', err);
      }
    });

    // Log outbound MQTT message for audit trail
    await prisma.mqttLog.create({
      data: {
        direction: 'outbound',
        topic,
        payload: payloadStr
      }
    });

    // Broadcast to socket clients that a command was sent
    if ((global as any).io) {
      (global as any).io.emit('mqtt_command', { topic, payload, timestamp: new Date().toISOString() });
    }

    return NextResponse.json({
      success: true,
      topic,
      payload: payloadStr,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('MQTT Publish API error:', error);
    return NextResponse.json(
      { error: 'Gagal mengirim perintah MQTT.' },
      { status: 500 }
    );
  }
}
