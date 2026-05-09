import { Button } from "primereact/button";

type SubmitButtonProps = {
  onClick: () => void;
};

function SubmitButton({onClick}: SubmitButtonProps){
    return (
        <div>
            <Button type="button" onClick={onClick}>Közzététel</Button>
        </div>
    );
}

export default SubmitButton;