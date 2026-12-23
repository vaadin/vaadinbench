import { useEffect, useRef, useState } from 'react';
import { ErrorPanel } from './App';
import './vets.css';

type Vet = { firstName: string; lastName: string; specialties: string[] };
const limit = 100000;

// UC-002. Reobserve after each page so a short viewport never needs a button.
export function VetsPage() {
  const [rows, setRows] = useState<Vet[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (done || error) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      fetch(`/api/vets?offset=${rows.length}&limit=${limit}`, { signal: controller.signal })
        .then(async response => {
          if (!response.ok) throw new Error((await response.json()).message);
          return response.json();
        })
        .then((page: Vet[]) => {
          setRows(previous => previous.concat(page));
          setDone(page.length < limit);
        })
        .catch(reason => {
          if (!controller.signal.aborted) setError(reason.message);
        });
    }, { root: end.current!.parentElement, rootMargin: '200px' });
    observer.observe(end.current!);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [rows.length, done, error]);

  if (error) return <ErrorPanel message={error} />;
  return <>
    <h2>Veterinarians</h2>
    <div className="scroller">
      <table className="vets">
        <thead><tr><th>First Name</th><th>Last Name</th><th>Specialties</th></tr></thead>
        <tbody>
          {rows.map((vet, index) => <tr key={index}>
            <td>{vet.firstName}</td>
            <td>{vet.lastName}</td>
            <td>{vet.specialties.join(', ') || 'none'}</td>
          </tr>)}
        </tbody>
      </table>
      <div ref={end} className="sentinel" />
    </div>
  </>;
}
