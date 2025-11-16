import { Component } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ToastrService } from 'ngx-toastr';
import { Router, Routes } from '@angular/router';
import { faPlay, faPlus } from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FontAwesomeModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class home {
  faPlay = faPlay;
  faPlus = faPlus;

  constructor(private toastr: ToastrService, private router: Router) {}

  ngOnInit(): void {
   
  }

  showSuccess(): void {
    this.toastr.success('This is a toast.', 'Hello');
  }

  viewStories(): void {
    this.router.navigateByUrl('/stories/viewer');
  }

  createStory(): void {
    this.router.navigateByUrl('/stories/maker');
  }

  createStoryCdk(): void {
    this.router.navigateByUrl('/stories/maker-cdk');
  }

}
