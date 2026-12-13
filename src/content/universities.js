// Universities and institutions shown in the registration form's drop-down (Pitch Perfect is open to
// undergraduates of any university in Sri Lanka). Add or fix names here; the list is sorted automatically.
// Anyone not listed picks "Other" and types the name, so this list never has to be complete.
const names = [
  'Asia Pacific Institute of Information Technology (APIIT)',
  'BCI Campus',
  'Bhiksu University of Sri Lanka',
  'Buddhist and Pali University of Sri Lanka',
  'CINEC Campus',
  'Eastern University, Sri Lanka',
  'ESOFT Metro Campus',
  'Gampaha Wickramarachchi University of Indigenous Medicine',
  'General Sir John Kotelawala Defence University (KDU)',
  'Horizon Campus',
  'ICBT Campus',
  'Informatics Institute of Technology (IIT)',
  'National Institute of Business Management (NIBM)',
  'NSBM Green University',
  'Ocean University of Sri Lanka',
  'Open University of Sri Lanka',
  'Rajarata University of Sri Lanka',
  'Sabaragamuwa University of Sri Lanka',
  'South Eastern University of Sri Lanka',
  'Sri Lanka Institute of Information Technology (SLIIT)',
  'Sri Lanka Technological Campus (SLTC)',
  'University of Colombo',
  'University of Jaffna',
  'University of Kelaniya',
  'University of Moratuwa',
  'University of Peradeniya',
  'University of Ruhuna',
  'University of Sri Jayewardenepura',
  'University of the Visual and Performing Arts',
  'University of Vavuniya',
  'University of Vocational Technology',
  'Uva Wellassa University',
  'Wayamba University of Sri Lanka',
]

export const universities = [...names].sort((a, b) => a.localeCompare(b, 'en'))
export const OTHER_UNIVERSITY = '__other__'
export const universityText = {
  placeholder: 'Select your university or institution',
  other: 'Other (type the name)',
  otherLabel: 'Name of your university or institution',
  otherPlaceholder: 'Type the full name',
  chooseError: 'Please choose your university or institution.',
  otherError: 'Please type the name of your university or institution.',
}
