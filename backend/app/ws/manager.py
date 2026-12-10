# Description: ระบบจัดการการเชื่อมต่อ WebSocket สำหรับหน้า OBS Overlay
# เก็บรายชื่อ Client ที่เชื่อมต่ออยู่ และใช้ส่งข้อมูล (Broadcast) ไปยังทุกหน้าจอพร้อมกัน

from fastapi import WebSocket
from typing import List

class ConnectionManager:
    def __init__(self):
        # Description: เก็บ List ของ WebSocket ที่กำลังเชื่อมต่ออยู่
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        """Description: ยอมรับการเชื่อมต่อและเพิ่มเข้า List"""
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        """Description: ลบการเชื่อมต่อที่หลุดออกจาก List"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        """Description: ส่งข้อมูล JSON ไปยังทุก Client ที่เชื่อมต่ออยู่"""
        # Debug log: แสดงทุกครั้งที่จะ broadcast พร้อมจำนวน client
        print(f"[DEBUG Broadcast] Sending: {message.get('type', 'unknown')} to {len(self.active_connections)} clients")
        if message.get('text'):
            print(f"[DEBUG Broadcast] Text: {message['text'][:50]}")
        
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)

# Description: สร้าง Instance ให้ใช้ร่วมกันทั้งระบบ
manager = ConnectionManager()