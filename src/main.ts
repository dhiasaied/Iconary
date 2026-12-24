import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideNgtRenderer } from 'angular-three/dom';
import '@fontsource-variable/rubik/wght.css';
import './styles.css';
import { App } from './app/app';

bootstrapApplication(App, {
  providers: [provideZonelessChangeDetection(), provideNgtRenderer()],
}).catch((e) => console.error(e));
