import { Injectable } from '@angular/core';
import { Client, Message } from '@stomp/stompjs';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root',
})
export class WebsocketService {
  private client: Client;
  private connected = false;

  constructor() {
    this.client = new Client({
      webSocketFactory: () => new SockJS(environment.wsUrl),
      reconnectDelay: 5000,
    });

    this.client.onConnect = () => {
      this.connected = true;
    };

    this.client.activate();
  }

  watchQuoteStatus(quoteId: number): Observable<string> {
    const subject = new Subject<string>();

    const subscribe = () => {
      this.client.subscribe(`/topic/quotes/${quoteId}`, (message: Message) => {
        subject.next(message.body);
      });
    };

    if (this.connected) {
      subscribe();
    } else {
      this.client.onConnect = () => {
        this.connected = true;
        subscribe();
      };
    }

    return subject.asObservable();
  }
}
