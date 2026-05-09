
import { Button } from 'primereact/button';
        
type SubmitButtonProps = {
  onClick: () => void;
};

function SubmitButton({onClick}: SubmitButtonProps){
    return (
        <div>
            <div>
            <Button type="button" onClick={onClick}>Bejelentkezés</Button>
        </div>
        </div>
    )
}

export default SubmitButton;